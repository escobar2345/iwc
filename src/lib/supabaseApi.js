import { ageYears } from './text.js'
import { supabase } from './supabaseClient.js'
import { createError } from './errors.js'

function fail(error) {
  if (!error) return
  const err = new Error(error.message || 'Something went wrong. Please try again.')
  err.code = error.code
  throw err
}

function db() {
  if (!supabase) throw createError('Supabase is not configured.', 'CONFIG')
  return supabase
}

function mapEdition(row) {
  if (!row) return null
  return {
    id: row.id,
    code: row.code,
    product: row.product,
    short: 'IWC',
    theme: row.theme,
    competitionDate: row.competition_date,
    eligibility: row.eligibility,
    feeNaira: row.fee_naira,
    registrationOpens: row.registration_opens,
    registrationCloses: row.registration_closes,
    registrationOpen: row.registration_open,
    submissionsOpen: row.submissions_open,
    votingOpen: row.voting_open,
    resultsPublished: row.results_published,
    judgeWeight: Number(row.judge_weight),
    voteWeight: Number(row.vote_weight),
    voteUnitPrice: row.vote_unit_price,
    voteMethod: row.vote_method,
    showVoteCounts: row.show_vote_counts,
    judgingLocked: row.judging_locked,
    contactEmail: row.contact_email,
    prizes: row.prizes || [],
  }
}

function mapContestant(row) {
  if (!row) return null
  const profile = row.profile || row.iwc_profiles || {}
  return {
    id: row.id,
    userId: row.user_id,
    code: row.code,
    category: row.category,
    title: row.title,
    body: row.body,
    status: row.status,
    public: row.is_public,
    paidAt: row.paid_at,
    createdAt: row.created_at,
    fullName: row.full_name || profile.full_name || '',
    institution: row.institution || profile.institution || '',
    state: row.state || profile.state || '',
    department: row.department || profile.department || '',
    level: row.level || profile.level || '',
    bio: row.bio || profile.bio || '',
    voteUnits: Number(row.vote_units || 0),
  }
}

export function createSupabaseApi() {
  const listeners = new Set()
  let channel

  function emit(ev) {
    for (const fn of [...listeners]) {
      try { fn(ev) } catch (err) { console.error(err) }
    }
  }

  async function editionRow() {
    const { data, error } = await db().from('editions').select('*').eq('id', 'iwc27').maybeSingle()
    fail(error)
    return mapEdition(data)
  }

  async function sessionUser() {
    const { data } = await db().auth.getSession()
    return data.session?.user || null
  }

  return {
    mode: 'supabase',
    async init() {
      db().auth.onAuthStateChange(() => emit({ type: 'auth' }))
      channel = db().channel('iwc-live')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'iwc_vote_totals' }, () => emit({ type: 'vote' }))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'iwc_contestants' }, () => emit({ type: 'entry' }))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'iwc_votes' }, () => emit({ type: 'hydrate' }))
        .subscribe()
    },
    subscribe(fn) {
      listeners.add(fn)
      return () => {
        listeners.delete(fn)
        if (!listeners.size && channel) db().removeChannel(channel)
      }
    },
    async signUp(input) {
      const age = ageYears(input.dateOfBirth)
      if (age == null) throw createError('Enter your date of birth.', 'VALIDATION', { fields: { dateOfBirth: 'Enter your date of birth.' } })
      if (age < 16) throw createError('Writers must be at least 16.', 'VALIDATION', { fields: { dateOfBirth: 'Writers must be at least 16.' } })
      if (age < 18 && !input.guardianConsent) {
        throw createError('A parent or guardian must consent.', 'VALIDATION', { fields: { guardianConsent: 'A parent or guardian must consent.' } })
      }
      const { data, error } = await db().auth.signUp({
        email: String(input.email || '').trim(),
        password: String(input.password || ''),
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
          data: {
            full_name: String(input.fullName || '').trim(),
            phone: String(input.phone || '').trim(),
            institution: String(input.institution || '').trim(),
            department: String(input.department || '').trim(),
            level: input.level || '',
            state: input.state || '',
            bio: String(input.bio || '').trim(),
            date_of_birth: input.dateOfBirth,
            guardian_name: String(input.guardianName || '').trim(),
            guardian_phone: String(input.guardianPhone || '').trim(),
            guardian_consent: input.guardianConsent ? 'true' : '',
            category: input.category,
            title: String(input.title || '').trim(),
            body: input.body || '',
            accept_rules: input.acceptRules ? 'true' : '',
          },
        },
      })
      fail(error)
      emit({ type: 'auth' })
      return { user: data.user, needsConfirmation: !data.session }
    },
    async signInContestant(input) {
      const { data, error } = await db().functions.invoke('contestant-login', { body: input })
      if (error) throw new Error(error.message || 'Those details do not match a paid registration.')
      if (data?.error) throw new Error(data.error)
      const { error: sessionError } = await db().auth.setSession({
        access_token: data.access_token,
        refresh_token: data.refresh_token,
      })
      fail(sessionError)
      emit({ type: 'auth' })
      return { user: await this.currentUser() }
    },
    async signIn(input) {
      const { data, error } = await db().auth.signInWithPassword({
        email: String(input.email || '').trim(),
        password: String(input.password || ''),
      })
      fail(error)
      emit({ type: 'auth' })
      return { user: data.user }
    },
    async signOut() {
      const { error } = await db().auth.signOut()
      fail(error)
      emit({ type: 'auth' })
    },
    async requestPasswordReset(email) {
      const { error } = await db().auth.resetPasswordForEmail(String(email || '').trim(), {
        redirectTo: `${window.location.origin}/reset`,
      })
      fail(error)
      return { sent: true }
    },
    async updatePassword({ password }) {
      const { error } = await db().auth.updateUser({ password: String(password || '') })
      fail(error)
      return { updated: true }
    },
    async currentUser() {
      const user = await sessionUser()
      if (!user) return null
      const { data, error } = await db().from('iwc_profiles').select('*').eq('id', user.id).maybeSingle()
      fail(error)
      if (!data) return { id: user.id, email: user.email, role: 'voter', fullName: user.email, emailConfirmed: !!user.email_confirmed_at }
      return {
        id: data.id, email: data.email, role: data.role, fullName: data.full_name, phone: data.phone,
        institution: data.institution, state: data.state, emailConfirmed: !!user.email_confirmed_at,
      }
    },
    async getSettings() { return editionRow() },
    async edition() { return editionRow() },
    async rubric() {
      const { data, error } = await db().from('iwc_rubric').select('*').eq('edition_id', 'iwc27')
      fail(error)
      return (data || []).map((r) => ({ key: r.key, label: r.label, max: r.max_points }))
    },
    async stats() {
      const { data, error } = await db().rpc('iwc_stats')
      fail(error)
      return data
    },
    async listPublic() {
      const { data, error } = await db().rpc('iwc_list_public')
      fail(error)
      return (data || []).map(mapContestant)
    },
    async getByCode(code) {
      const { data, error } = await db().rpc('iwc_get_contestant', { p_code: code })
      fail(error)
      return data ? mapContestant(data) : null
    },
    async dashboard() {
      const { data, error } = await db().rpc('iwc_dashboard')
      fail(error)
      const contestant = data?.contestant ? mapContestant(data.contestant) : null
      return { profile: data.profile, contestant, entry: contestant, payments: data.payments || [], certificates: data.certificates || [], edition: mapEdition(data.edition) }
    },
    async saveEntry(input) {
      const { data, error } = await db().rpc('iwc_save_entry', { p_category: input.category, p_title: input.title, p_body: input.body })
      fail(error)
      emit({ type: 'entry' })
      return mapContestant(data)
    },
    async confirmRegistrationPayment() {
      throw createError('Live registration payments are confirmed by Paystack, not by the browser.', 'PAYMENT')
    },
    async purchaseVotes() {
      throw createError('Live votes are credited by the Paystack webhook, not by the browser.', 'PAYMENT')
    },
    async startCheckout(input) {
      const { data, error } = await db().functions.invoke('paystack-init', { body: input })
      if (error) throw new Error(error.message || 'Could not start the payment.')
      if (data?.error) throw new Error(data.error)
      return { demo: false, reference: data.reference, authorizationUrl: data.authorization_url, kind: input.kind }
    },
    async verifyCheckout(reference) {
      const { data, error } = await db().functions.invoke('paystack-verify', { body: { reference } })
      if (error) throw new Error(error.message || 'Could not verify the payment.')
      return data
    },
    async judgeQueue() {
      const { data, error } = await db().rpc('iwc_judge_queue')
      fail(error)
      return (data || []).map((row) => ({ ...mapContestant(row), myScore: row.my_score }))
    },
    async saveScore(input) {
      const { data, error } = await db().rpc('iwc_save_score', {
        p_contestant: input.contestantId, p_marks: input.marks, p_comment: input.comment || '', p_conflict: !!input.conflict,
      })
      fail(error)
      return data
    },
    async finaliseMyScores() {
      const { error } = await db().rpc('iwc_finalise_scores')
      fail(error)
    },
    async adminPeople() {
      const { data, error } = await db().rpc('iwc_admin_people')
      fail(error)
      return (data || []).map((person) => ({
        ...person,
        contestant: person.contestant ? { ...person.contestant, public: person.contestant.is_public, paidAt: person.contestant.paid_at } : null,
      }))
    },
    async adminPayments() {
      const { data, error } = await db().from('iwc_payments').select('*').order('created_at', { ascending: false })
      fail(error)
      return data || []
    },
    async adminVotes() {
      const { data, error } = await db().from('iwc_votes').select('*').order('created_at', { ascending: false })
      fail(error)
      return data || []
    },
    async setRole(id, role) {
      const { error } = await db().rpc('iwc_set_role', { p_user: id, p_role: role })
      fail(error)
    },
    async setContestantStatus(id, status) {
      const { data, error } = await db().rpc('iwc_set_status', { p_id: id, p_status: status })
      fail(error)
      return data
    },
    async updateEdition(patch) {
      const { data, error } = await db().rpc('iwc_update_edition', { p_patch: patch })
      fail(error)
      emit({ type: 'settings' })
      return mapEdition(data)
    },
    async setRubric(rows) {
      const { data, error } = await db().rpc('iwc_set_rubric', { p_rows: rows })
      fail(error)
      return data
    },
    async adjustVotes(input) {
      const { error } = await db().rpc('iwc_adjust_votes', { p_contestant: input.contestantId, p_units: input.units, p_reason: input.reason })
      fail(error)
    },
    async removeVote(id, reason) {
      const { error } = await db().rpc('iwc_remove_vote', { p_id: id, p_reason: reason })
      fail(error)
    },
    async results(opts) {
      const { data, error } = await db().rpc('iwc_results', { p_preview: !!opts?.preview })
      fail(error)
      return data
    },
    async issueCertificate(input) {
      const { data, error } = await db().rpc('iwc_issue_certificate', { p_user: input.userId, p_award: input.award })
      fail(error)
      return data
    },
    async verifyCertificate(code) {
      const { data, error } = await db().rpc('iwc_verify_certificate', { p_code: code })
      fail(error)
      return data
    },
    async news() {
      const { data, error } = await db().from('iwc_news').select('*').eq('status', 'published').order('published_at', { ascending: false })
      fail(error)
      return data || []
    },
    async faqs() {
      const { data, error } = await db().from('iwc_faqs').select('q, a').order('sort')
      fail(error)
      return data || []
    },
    async partners() {
      const { data, error } = await db().from('iwc_partners').select('name, note')
      fail(error)
      return data || []
    },
    async auditLog() {
      const { data, error } = await db().from('iwc_audit').select('*').order('at', { ascending: false }).limit(40)
      fail(error)
      return data || []
    },
    async page(key) {
      const { data, error } = await db().from('iwc_pages').select('body').eq('key', key).maybeSingle()
      fail(error)
      return data?.body || ''
    },
    async savePage(key, text) {
      const { error } = await db().from('iwc_pages').upsert({ key, body: text })
      fail(error)
    },
    async addNews(post) {
      const { error } = await db().from('iwc_news').insert({ slug: post.slug, title: post.title, body: post.body, status: post.status || 'published' })
      fail(error)
    },
    async sendMessage(input) {
      const { data, error } = await db().rpc('iwc_send_message', { p_name: input.name, p_email: input.email, p_message: input.message })
      fail(error)
      return data
    },
    async listMessages() {
      const { data, error } = await db().from('iwc_messages').select('*').order('created_at', { ascending: false })
      fail(error)
      return (data || []).map((m) => ({ ...m, createdAt: m.created_at }))
    },
    async uploadAvatar() {
      throw createError('Profile photos are not stored yet.', 'UNSUPPORTED')
    },
  }
}
