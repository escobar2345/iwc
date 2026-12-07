import { flagsForVote, rankCategory } from './rules.js'
import { deviceId } from './device.js'
import { voteViaEdge } from './env.js'
import { supabase } from './supabaseClient.js'
import { ENTRY_LIST_COLUMNS, mapEntry, mapProfile, mapScore, mapSettings, mapVote } from './map.js'

function fail(error) {
  if (!error) return
  const err = new Error(error.message || 'Something went wrong. Please try again.')
  err.code = error.code
  throw err
}

async function voteError(error) {
  let message = error?.message || 'Could not record that vote.'
  try {
    if (error?.context?.json) {
      const payload = await error.context.json()
      if (payload?.error) message = payload.error
    }
  } catch {
    /* keep message */
  }
  throw new Error(message)
}

export function createSupabaseApi() {
  const listeners = new Set()
  let channel

  function emit(ev) {
    for (const fn of [...listeners]) {
      try { fn(ev) } catch (err) { console.error(err) }
    }
  }

  async function sessionUser() {
    const { data } = await supabase.auth.getSession()
    return data.session?.user || null
  }

  async function loadProfile(user) {
    const current = user || await sessionUser()
    if (!current) return null
    const { data, error } = await supabase.from('profiles').select('*').eq('id', current.id).maybeSingle()
    fail(error)
    return mapProfile(data, current)
  }

  return {
    mode: 'supabase',
    async init() {
      supabase.auth.onAuthStateChange(() => emit({ type: 'auth' }))
      channel = supabase
        .channel('iwc-live')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'entries' }, (payload) => {
          emit({ type: 'entry', entry: mapEntry(payload.new) })
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'votes' }, () => {
          emit({ type: 'vote' })
        })
        .subscribe()
    },
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    async signUp(input) {
      const asContestant = !!input.asContestant
      const { data, error } = await supabase.auth.signUp({
        email: String(input.email || '').trim(),
        password: String(input.password || ''),
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
          data: {
            full_name: String(input.fullName || '').trim(),
            pen_name: asContestant ? String(input.penName || '').trim() : '',
            phone: asContestant ? String(input.phone || '').trim() : '',
            state: asContestant ? input.state || '' : '',
            age: asContestant ? String(input.age ?? '') : '',
            bio: asContestant ? String(input.bio || '').trim() : '',
            show_full_name: input.showFullName ? 'true' : 'false',
            as_contestant: asContestant ? 'true' : 'false',
            accept_rules: input.acceptRules ? 'true' : 'false',
            accept_original: input.acceptOriginal ? 'true' : 'false',
            accept_public: input.acceptPublic ? 'true' : 'false',
            guardian_name: String(input.guardianName || '').trim(),
            guardian_consent: input.guardianConsent ? 'true' : 'false',
          },
        },
      })
      if (error) {
        if (/already registered/i.test(error.message)) {
          throw new Error('An account with this email already exists. Sign in instead.')
        }
        throw new Error(error.message)
      }
      if (!data.session) return { user: null, needsConfirmation: true }
      return { user: await loadProfile(data.session.user), needsConfirmation: false }
    },
    async signIn(input) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: String(input.email || '').trim(),
        password: String(input.password || ''),
      })
      if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Email or password does not match.' : error.message)
      return { user: await loadProfile(data.user) }
    },
    async signOut() {
      const { error } = await supabase.auth.signOut()
      fail(error)
    },
    async currentUser() { return loadProfile() },
    async becomeContestant(input) {
      const { data, error } = await supabase.rpc('become_contestant', {
        p: {
          full_name: String(input.fullName || '').trim(),
          pen_name: String(input.penName || '').trim(),
          phone: String(input.phone || '').trim(),
          state: input.state || '',
          age: Number(input.age),
          bio: String(input.bio || '').trim(),
          show_full_name: !!input.showFullName,
          guardian_name: String(input.guardianName || '').trim(),
          guardian_consent: !!input.guardianConsent,
          accept_rules: !!input.acceptRules,
          accept_original: !!input.acceptOriginal,
          accept_public: !!input.acceptPublic,
        },
      })
      fail(error)
      return mapProfile(data, await sessionUser())
    },
    async getSettings() {
      const { data, error } = await supabase.from('settings').select('*').eq('id', 1).single()
      fail(error)
      return mapSettings(data)
    },
    async stats() {
      const { data, error } = await supabase.rpc('public_stats')
      fail(error)
      return { entries: data.entries || 0, votes: data.votes || 0, writers: data.writers || 0 }
    },
    async listPublished() {
      const { data, error } = await supabase
        .from('entries')
        .select(ENTRY_LIST_COLUMNS)
        .eq('status', 'published')
        .order('vote_count', { ascending: false })
        .limit(500)
      fail(error)
      return (data || []).map(mapEntry)
    },
    async getByCode(code) {
      const { data, error } = await supabase
        .from('entries')
        .select('*')
        .eq('public_code', String(code || '').toUpperCase())
        .maybeSingle()
      fail(error)
      return mapEntry(data)
    },
    async myVoteIds() {
      const user = await sessionUser()
      if (!user) return []
      const { data, error } = await supabase.from('votes').select('entry_id').eq('voter_id', user.id).is('removed_at', null)
      fail(error)
      return (data || []).map((r) => r.entry_id)
    },
    async dashboard() {
      const profile = await loadProfile()
      if (!profile) throw new Error('Sign in to continue.')
      const { data, error } = await supabase.from('entries').select('*').eq('author_id', profile.id).maybeSingle()
      fail(error)
      return { profile, entry: mapEntry(data), settings: await this.getSettings() }
    },
    async saveEntry(input) {
      const { data, error } = await supabase.rpc('save_my_entry', {
        p_title: String(input.title || '').trim(),
        p_category: input.category || null,
        p_body: String(input.body || ''),
        p_inspiration: String(input.inspiration || '').trim(),
        p_submit: !!input.submit,
        p_as_draft: !!input.asDraft,
        p_original: !!input.original,
      })
      fail(error)
      return mapEntry(data)
    },
    async vote(entryId) {
      const body = {
        entry_id: entryId,
        client_hint: deviceId(),
        user_agent: navigator.userAgent.slice(0, 300),
      }
      if (voteViaEdge()) {
        const invoked = await supabase.functions.invoke('cast-vote', { body })
        if (!invoked.error) return invoked.data
        const status = invoked.error?.context?.status
        const missing = status === 404 || /Failed to send a request|not found|relay/i.test(invoked.error.message || '')
        if (!missing) await voteError(invoked.error)
      }
      const { data, error } = await supabase.rpc('cast_vote', {
        p_entry_id: entryId,
        p_client_hint: body.client_hint,
        p_user_agent: body.user_agent,
      })
      fail(error)
      return data
    },
    async judgeQueue() {
      const user = await sessionUser()
      if (!user) throw new Error('Sign in to continue.')
      const { data, error } = await supabase
        .from('entries')
        .select('*')
        .in('status', ['submitted', 'published'])
        .order('title')
      fail(error)
      const scores = await supabase.from('scores').select('*').eq('judge_id', user.id)
      fail(scores.error)
      const mine = (scores.data || []).map(mapScore)
      return (data || [])
        .map((row) => ({ ...mapEntry(row), myScore: mine.find((s) => s.entryId === row.id) || null }))
        .sort((a, b) => Number(!!a.myScore) - Number(!!b.myScore) || a.title.localeCompare(b.title))
    },
    async saveScore(input) {
      const { data, error } = await supabase.rpc('save_my_score', {
        p_entry_id: input.entryId,
        p_craft: Number(input.craft),
        p_originality: Number(input.originality),
        p_theme: Number(input.theme),
        p_language: Number(input.language),
        p_comment: String(input.comment || '').trim(),
      })
      fail(error)
      return mapScore(data)
    },
    async adminContestants() {
      const { data, error } = await supabase.from('profiles').select('*').order('full_name')
      fail(error)
      return (data || []).map((row) => mapProfile(row, null))
    },
    async adminEntries() {
      const { data, error } = await supabase.from('entries').select(ENTRY_LIST_COLUMNS).order('updated_at', { ascending: false })
      fail(error)
      return (data || []).map(mapEntry)
    },
    async adminVotes() {
      const [votes, profiles, entries] = await Promise.all([
        supabase.from('votes').select('*').order('created_at', { ascending: false }).limit(1000),
        supabase.from('profiles').select('id, email, full_name, created_at'),
        supabase.from('entries').select('id, title, public_code'),
      ])
      fail(votes.error)
      fail(profiles.error)
      fail(entries.error)
      const mappedVotes = (votes.data || []).map(mapVote)
      const mappedProfiles = (profiles.data || []).map((p) => ({
        id: p.id,
        email: p.email,
        fullName: p.full_name,
        createdAt: p.created_at,
      }))
      const byEntry = new Map((entries.data || []).map((e) => [e.id, e]))
      return mappedVotes.map((v) => {
        const voter = mappedProfiles.find((p) => p.id === v.voterId)
        const entry = byEntry.get(v.entryId)
        return {
          ...v,
          voterEmail: voter?.email || '',
          voterName: voter?.fullName || '',
          voterCreatedAt: voter?.createdAt || null,
          entryTitle: entry?.title || '',
          publicCode: entry?.public_code || '',
          flags: flagsForVote(v, { votes: mappedVotes, profiles: mappedProfiles }),
        }
      })
    },
    async setRole(id, role) {
      const { error } = await supabase.rpc('admin_set_role', { p_user: id, p_role: role })
      fail(error)
    },
    async setBanned(id, banned) {
      const { error } = await supabase.rpc('admin_set_banned', { p_user: id, p_banned: banned })
      fail(error)
    },
    async setEntryStatus(id, status) {
      const { data, error } = await supabase.rpc('admin_set_entry_status', { p_entry: id, p_status: status })
      fail(error)
      return mapEntry(data)
    },
    async removeVote(id, reason) {
      const { error } = await supabase.rpc('admin_remove_vote', { p_vote: id, p_reason: reason })
      fail(error)
    },
    async updateSettings(patch) {
      const { data, error } = await supabase.rpc('admin_update_settings', {
        p: {
          registration_open: patch.registrationOpen,
          submissions_open: patch.submissionsOpen,
          voting_open: patch.votingOpen,
          results_published: patch.resultsPublished,
          auto_publish: patch.autoPublish,
          vote_weight: patch.voteWeight,
          judge_weight: patch.judgeWeight,
          max_votes_per_10_min: patch.maxVotesPer10Min,
          require_confirmed_email: patch.requireConfirmedEmail,
        },
      })
      fail(error)
      return mapSettings(data)
    },
    async results({ preview = false } = {}) {
      const settings = await this.getSettings()
      const { data, error } = await supabase.rpc('results_source', { p_preview: preview })
      fail(error)
      const rows = data?.rows || []
      const entries = rows.map((row) => ({
        id: row.id,
        publicCode: row.public_code,
        title: row.title,
        category: row.category,
        authorPenName: row.author_pen_name,
        authorState: row.author_state,
        authorPublicName: row.author_public_name,
        voteCount: row.vote_count,
        excerpt: row.excerpt || '',
      }))
      const scores = rows.flatMap((row) => {
        if (!row.judge_count) return []
        const n = Number(row.judge_avg)
        return Array.from({ length: row.judge_count }, () => ({
          entryId: row.id,
          craft: n,
          originality: n,
          theme: n,
          language: n,
        }))
      })
      return {
        published: !!data?.published,
        poetry: rankCategory(entries.filter((e) => e.category === 'poem'), scores, settings),
        story: rankCategory(entries.filter((e) => e.category === 'story'), scores, settings),
      }
    },
    async uploadAvatar(file) {
      if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Use a JPEG, PNG, or WebP photo.')
      if (file.size > 400 * 1024) throw new Error('Use a photo under 400KB so it loads quickly on a phone.')
      const user = await sessionUser()
      if (!user) throw new Error('Sign in to continue.')
      const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
      const path = `${user.id}/avatar.${ext}`
      const up = await supabase.storage.from('avatars').upload(path, file, { upsert: true, contentType: file.type, cacheControl: '3600' })
      fail(up.error)
      const { data } = supabase.storage.from('avatars').getPublicUrl(path)
      const url = `${data.publicUrl}?v=${Date.now()}`
      const saved = await supabase.rpc('set_avatar', { p_url: url })
      fail(saved.error)
      return url
    },
    _channel() { return channel },
  }
}
