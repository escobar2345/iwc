import { createError } from './errors.js'
import { defaultSettings } from './settings.js'
import { assessVote, flagsForVote, rankCategory, validateContestant, validateDraft, validateEntry, validateReader } from './rules.js'
import { countLines, countWords, excerpt, makeCode, normalEmail } from './text.js'

function clone(v) {
  return v == null ? v : structuredClone(v)
}

function uid() {
  return crypto.randomUUID()
}

function scoreInt(v) {
  if (typeof v === 'number' && Number.isInteger(v)) return v
  if (typeof v === 'string' && /^\d+$/.test(v)) return Number(v)
  return NaN
}

export function emptyState() {
  return {
    users: [],
    profiles: [],
    entries: [],
    votes: [],
    scores: [],
    settings: defaultSettings(),
  }
}

export function createStore(initial, { now = () => new Date() } = {}) {
  const state = clone(initial || emptyState())
  state.settings = { ...defaultSettings(), ...(state.settings || {}) }
  let actorId = null
  const listeners = new Set()

  function clock() {
    const n = now()
    return n instanceof Date ? n : new Date(n)
  }
  function iso() {
    return clock().toISOString()
  }
  function emit(ev) {
    for (const fn of [...listeners]) {
      try { fn(ev) } catch (err) { console.error(err) }
    }
  }
  function actor() {
    if (!actorId) return null
    return state.profiles.find((p) => p.id === actorId) || null
  }
  function requireActor() {
    const me = actor()
    if (!me) throw createError('Sign in to continue.', 'AUTH')
    return me
  }
  function requireAdmin() {
    const me = requireActor()
    if (me.role !== 'admin') throw createError('Admins only.', 'FORBIDDEN')
    return me
  }
  function userById(id) {
    return state.users.find((u) => u.id === id) || null
  }
  function toProfile(p) {
    if (!p) return null
    const user = userById(p.id)
    const out = clone(p)
    out.emailConfirmed = !!user?.emailConfirmed
    return out
  }
  function snapshotAuthor(entry, profile) {
    entry.authorPenName = profile.penName || ''
    entry.authorState = profile.state || ''
    entry.authorPublicName = profile.showFullName ? profile.fullName : null
  }
  function recompute(entryId) {
    const entry = state.entries.find((e) => e.id === entryId)
    if (!entry) return
    entry.voteCount = state.votes.filter((v) => v.entryId === entryId && !v.removedAt).length
  }
  function withoutBody(entry) {
    const c = clone(entry)
    delete c.body
    return c
  }

  function signUp(input) {
    const asContestant = !!input.asContestant
    const fields = asContestant
      ? validateContestant(input, { registrationOpen: state.settings.registrationOpen })
      : validateReader(input)
    if (Object.keys(fields).length) {
      throw createError(fields.form || Object.values(fields)[0], 'VALIDATION', { fields })
    }
    const email = normalEmail(input.email)
    if (state.users.some((u) => u.email === email)) {
      throw createError('An account with this email already exists. Sign in instead.', 'DUPLICATE', {
        fields: { email: 'An account with this email already exists. Sign in instead.' },
      })
    }
    const id = uid()
    const createdAt = iso()
    const age = asContestant ? Number(input.age) : null
    state.users.push({
      id,
      email,
      password: String(input.password),
      emailConfirmed: true,
      createdAt,
    })
    state.profiles.push({
      id,
      email,
      fullName: String(input.fullName || '').trim(),
      penName: asContestant ? String(input.penName || '').trim() : '',
      phone: asContestant ? String(input.phone || '').trim() : '',
      state: asContestant ? input.state : '',
      role: asContestant ? 'contestant' : 'voter',
      bio: asContestant ? String(input.bio || '').trim().slice(0, 280) : '',
      age,
      showFullName: asContestant ? !!input.showFullName : false,
      guardianName: asContestant ? String(input.guardianName || '').trim() || null : null,
      guardianConsent: asContestant ? !!input.guardianConsent : false,
      consentAt: asContestant ? createdAt : null,
      banned: false,
      avatarUrl: '',
      createdAt,
    })
    actorId = id
    emit({ type: 'auth' })
    return toProfile(actor())
  }

  function signIn({ email, password }) {
    const user = state.users.find((u) => u.email === normalEmail(email))
    if (!user || user.password !== String(password)) {
      throw createError('Email or password does not match.', 'AUTH')
    }
    actorId = user.id
    emit({ type: 'auth' })
    return toProfile(actor())
  }

  function signOut() {
    actorId = null
    emit({ type: 'auth' })
  }

  function becomeContestant(input) {
    const me = requireActor()
    if (me.banned) throw createError('This account is suspended. Contact the organisers.', 'FORBIDDEN')
    if (me.role === 'judge' || me.role === 'admin') {
      throw createError('This account already has a staff role.', 'FORBIDDEN')
    }
    const fields = validateContestant(input, { registrationOpen: state.settings.registrationOpen })
    if (Object.keys(fields).length) {
      throw createError(fields.form || Object.values(fields)[0], 'VALIDATION', { fields })
    }
    me.fullName = String(input.fullName || '').trim()
    me.penName = String(input.penName || '').trim()
    me.phone = String(input.phone || '').trim()
    me.state = input.state
    me.bio = String(input.bio || '').trim().slice(0, 280)
    me.age = Number(input.age)
    me.showFullName = !!input.showFullName
    me.guardianName = String(input.guardianName || '').trim() || null
    me.guardianConsent = !!input.guardianConsent
    me.consentAt = me.consentAt || iso()
    if (me.role === 'voter') me.role = 'contestant'
    const entry = state.entries.find((e) => e.authorId === me.id)
    if (entry) snapshotAuthor(entry, me)
    emit({ type: 'profile' })
    return toProfile(me)
  }

  function saveEntry(input) {
    const me = requireActor()
    if (me.banned) throw createError('This account is suspended. Contact the organisers.', 'FORBIDDEN')
    if (me.role !== 'contestant' && me.role !== 'admin') {
      throw createError('Register as a contestant before you submit work.', 'FORBIDDEN')
    }
    if (!state.settings.submissionsOpen) throw createError('Submissions are closed.', 'CLOSED')
    const existing = state.entries.find((e) => e.authorId === me.id)
    if (existing && ['published', 'hidden', 'disqualified'].includes(existing.status)) {
      throw createError('This entry is locked. Contact the organisers if you need a correction.', 'LOCKED')
    }
    const submit = !!input.submit
    let words = countWords(input.body || '')
    let lines = countLines(input.body || '')
    let status = 'draft'
    if (submit) {
      const checked = validateEntry(input)
      if (Object.keys(checked.errors).length) {
        throw createError(Object.values(checked.errors)[0], 'VALIDATION', { fields: checked.errors })
      }
      words = checked.words
      lines = checked.lines
      status = state.settings.autoPublish ? 'published' : 'submitted'
    } else {
      const errors = validateDraft(input)
      if (Object.keys(errors).length) throw createError(Object.values(errors)[0], 'VALIDATION', { fields: errors })
      if (input.asDraft || !existing) status = 'draft'
      else status = existing.status
    }
    const stamp = iso()
    const row = existing || {
      id: uid(),
      publicCode: makeCode(state.entries.map((e) => e.publicCode)),
      authorId: me.id,
      createdAt: stamp,
      submittedAt: null,
      voteCount: 0,
    }
    row.title = String(input.title || '').trim()
    row.category = input.category === 'poem' || input.category === 'story' ? input.category : (existing?.category || null)
    row.body = String(input.body || '')
    row.inspiration = String(input.inspiration || '').trim()
    row.excerpt = excerpt(row.body)
    row.wordCount = words
    row.lineCount = lines
    row.status = status
    row.updatedAt = stamp
    if ((status === 'submitted' || status === 'published') && !row.submittedAt) row.submittedAt = stamp
    snapshotAuthor(row, me)
    if (!existing) state.entries.push(row)
    emit({ type: 'entry', entryId: row.id })
    return clone(row)
  }

  function vote(entryId, meta = {}) {
    const me = requireActor()
    const user = userById(me.id)
    const entry = state.entries.find((e) => e.id === entryId)
    const existing = state.votes.find((v) => v.entryId === entryId && v.voterId === me.id)
    const since = clock().getTime() - 10 * 60 * 1000
    const recentCount = state.votes.filter((v) => v.voterId === me.id && !v.removedAt && new Date(v.createdAt).getTime() > since).length
    const verdict = assessVote({
      settings: state.settings,
      entry,
      voterProfile: me,
      voterUser: user,
      existingVote: existing,
      recentCount,
    })
    if (!verdict.ok) throw createError(verdict.message, verdict.code)
    state.votes.push({
      id: uid(),
      entryId,
      voterId: me.id,
      createdAt: iso(),
      userAgent: String(meta.userAgent || '').slice(0, 300),
      clientHint: String(meta.clientHint || '').slice(0, 64),
      ipHash: null,
      ipBound: false,
      removedAt: null,
      removedBy: null,
      removalReason: null,
    })
    recompute(entryId)
    emit({ type: 'vote', entryId })
    return { voteCount: entry.voteCount, entryId }
  }

  function saveScore(input) {
    const me = requireActor()
    if (!['judge', 'admin'].includes(me.role)) throw createError('Judges only.', 'FORBIDDEN')
    if (state.settings.resultsPublished) throw createError('Results are published. Scores are locked.', 'LOCKED')
    const entry = state.entries.find((e) => e.id === input.entryId)
    if (!entry || !['submitted', 'published'].includes(entry.status)) {
      throw createError('This entry is not open for scoring.', 'VALIDATION')
    }
    const craft = scoreInt(input.craft)
    const originality = scoreInt(input.originality)
    const theme = scoreInt(input.theme)
    const language = scoreInt(input.language)
    for (const n of [craft, originality, theme, language]) {
      if (!Number.isInteger(n) || n < 1 || n > 10) throw createError('Score each part from 1 to 10.', 'VALIDATION')
    }
    const comment = String(input.comment || '').trim()
    if (comment.length > 800) throw createError('Keep the note under 800 characters.', 'VALIDATION')
    let row = state.scores.find((s) => s.entryId === entry.id && s.judgeId === me.id)
    if (!row) {
      row = { id: uid(), entryId: entry.id, judgeId: me.id }
      state.scores.push(row)
    }
    Object.assign(row, { craft, originality, theme, language, comment, updatedAt: iso() })
    emit({ type: 'score', entryId: entry.id })
    return clone(row)
  }

  function setEntryStatus(id, status) {
    requireAdmin()
    const entry = state.entries.find((e) => e.id === id)
    if (!entry) throw createError('Entry not found.', 'NOT_FOUND')
    const allowed = ['draft', 'submitted', 'published', 'hidden', 'disqualified']
    if (!allowed.includes(status)) throw createError('Unknown status.', 'VALIDATION')
    if (status === 'published') {
      const { errors } = validateEntry({ ...entry, original: true })
      if (Object.keys(errors).length) throw createError(Object.values(errors)[0], 'VALIDATION')
    }
    entry.status = status
    if ((status === 'submitted' || status === 'published') && !entry.submittedAt) entry.submittedAt = iso()
    entry.updatedAt = iso()
    emit({ type: 'entry', entryId: entry.id })
    return clone(entry)
  }

  function updateSettings(patch) {
    requireAdmin()
    const next = { ...state.settings }
    const keys = ['registrationOpen', 'submissionsOpen', 'votingOpen', 'resultsPublished', 'autoPublish', 'voteWeight', 'judgeWeight', 'maxVotesPer10Min', 'requireConfirmedEmail']
    for (const k of keys) if (k in patch) next[k] = patch[k]
    next.voteWeight = Number(next.voteWeight)
    next.judgeWeight = Number(next.judgeWeight)
    next.maxVotesPer10Min = Number(next.maxVotesPer10Min)
    if (Math.abs(next.voteWeight + next.judgeWeight - 1) > 0.001) {
      throw createError('Vote weight and judge weight must add up to 100%.', 'VALIDATION')
    }
    if (!Number.isInteger(next.maxVotesPer10Min) || next.maxVotesPer10Min < 1 || next.maxVotesPer10Min > 100) {
      throw createError('The rate limit must be a whole number from 1 to 100.', 'VALIDATION')
    }
    state.settings = next
    emit({ type: 'settings' })
    return clone(next)
  }

  function setRole(id, role) {
    const me = requireAdmin()
    if (!['voter', 'contestant', 'judge', 'admin'].includes(role)) throw createError('Unknown role.', 'VALIDATION')
    const p = state.profiles.find((x) => x.id === id)
    if (!p) throw createError('Person not found.', 'NOT_FOUND')
    if (p.id === me.id && role !== 'admin') throw createError('Ask another admin to change your role.', 'FORBIDDEN')
    if (p.role === 'admin' && role !== 'admin' && state.profiles.filter((x) => x.role === 'admin').length <= 1) {
      throw createError('Keep at least one admin.', 'FORBIDDEN')
    }
    p.role = role
    emit({ type: 'profile' })
    return toProfile(p)
  }

  function setBanned(id, banned) {
    const me = requireAdmin()
    if (id === me.id) throw createError('You cannot suspend your own account.', 'FORBIDDEN')
    const p = state.profiles.find((x) => x.id === id)
    if (!p) throw createError('Person not found.', 'NOT_FOUND')
    p.banned = !!banned
    emit({ type: 'profile' })
    return toProfile(p)
  }

  function removeVote(id, reason) {
    const me = requireAdmin()
    const vote = state.votes.find((v) => v.id === id)
    if (!vote) throw createError('Vote not found.', 'NOT_FOUND')
    if (vote.removedAt) throw createError('That vote is already removed.', 'VALIDATION')
    if (!String(reason || '').trim()) throw createError('Add a reason.', 'VALIDATION')
    vote.removedAt = iso()
    vote.removedBy = me.id
    vote.removalReason = String(reason).trim().slice(0, 300)
    recompute(vote.entryId)
    emit({ type: 'vote', entryId: vote.entryId })
    return clone(vote)
  }

  function uploadAvatar(dataUrl) {
    const me = requireActor()
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
      throw createError('Use a JPEG, PNG, or WebP photo.', 'VALIDATION')
    }
    if (dataUrl.length > 550_000) throw createError('Use a photo under 400KB so it loads quickly on a phone.', 'VALIDATION')
    me.avatarUrl = dataUrl
    emit({ type: 'profile' })
    return dataUrl
  }

  function results({ preview = false } = {}) {
    const isAdmin = actor()?.role === 'admin'
    if (!state.settings.resultsPublished && !(preview && isAdmin)) {
      return { published: false, poetry: [], story: [] }
    }
    const published = state.entries.filter((e) => e.status === 'published').map((e) => withoutBody(e))
    return {
      published: state.settings.resultsPublished,
      poetry: rankCategory(published.filter((e) => e.category === 'poem'), state.scores, state.settings),
      story: rankCategory(published.filter((e) => e.category === 'story'), state.scores, state.settings),
    }
  }

  return {
    dump() { return clone(state) },
    replaceState(next) {
      state.users = next.users || []
      state.profiles = next.profiles || []
      state.entries = next.entries || []
      state.votes = next.votes || []
      state.scores = next.scores || []
      state.settings = { ...defaultSettings(), ...(next.settings || {}) }
      emit({ type: 'hydrate' })
    },
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    setActor(id) { actorId = id || null },
    current() { return toProfile(actor()) },
    signUp,
    signIn,
    signOut,
    becomeContestant,
    getSettings() { return clone(state.settings) },
    stats() {
      const published = state.entries.filter((e) => e.status === 'published')
      return {
        entries: published.length,
        votes: published.reduce((a, e) => a + e.voteCount, 0),
        writers: state.profiles.filter((p) => p.role === 'contestant').length,
      }
    },
    listPublished() {
      return state.entries
        .filter((e) => e.status === 'published')
        .map(withoutBody)
        .sort((a, b) => b.voteCount - a.voteCount || a.title.localeCompare(b.title))
    },
    getByCode(code) {
      const entry = state.entries.find((e) => e.publicCode.toLowerCase() === String(code || '').toLowerCase())
      if (!entry) return null
      const me = actor()
      const can = entry.status === 'published'
        || (me && me.id === entry.authorId)
        || (me && me.role === 'admin')
        || (me && (me.role === 'judge' || me.role === 'admin') && ['submitted', 'published'].includes(entry.status))
      if (!can) return null
      return clone(entry)
    },
    myVoteIds() {
      if (!actorId) return []
      return state.votes.filter((v) => v.voterId === actorId && !v.removedAt).map((v) => v.entryId)
    },
    dashboard() {
      const me = requireActor()
      const entry = state.entries.find((e) => e.authorId === me.id) || null
      return { profile: toProfile(me), entry: clone(entry), settings: clone(state.settings) }
    },
    saveEntry,
    vote,
    judgeQueue() {
      const me = requireActor()
      if (!['judge', 'admin'].includes(me.role)) throw createError('Judges only.', 'FORBIDDEN')
      const mine = state.scores.filter((s) => s.judgeId === me.id)
      return state.entries
        .filter((e) => ['submitted', 'published'].includes(e.status))
        .map((e) => ({ ...clone(e), myScore: clone(mine.find((s) => s.entryId === e.id) || null) }))
        .sort((a, b) => Number(!!a.myScore) - Number(!!b.myScore) || a.title.localeCompare(b.title))
    },
    saveScore,
    adminContestants() {
      requireAdmin()
      return state.profiles
        .map((p) => toProfile(p))
        .sort((a, b) => a.fullName.localeCompare(b.fullName))
    },
    adminEntries() {
      requireAdmin()
      return state.entries.map(withoutBody).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
    },
    adminVotes() {
      requireAdmin()
      return state.votes
        .map((v) => {
          const voter = state.profiles.find((p) => p.id === v.voterId)
          const entry = state.entries.find((e) => e.id === v.entryId)
          return {
            ...clone(v),
            voterEmail: voter?.email || '',
            voterName: voter?.fullName || '',
            voterCreatedAt: voter?.createdAt || null,
            entryTitle: entry?.title || '',
            publicCode: entry?.publicCode || '',
            flags: flagsForVote(v, { votes: state.votes, profiles: state.profiles }),
          }
        })
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    },
    setRole,
    setBanned,
    setEntryStatus,
    removeVote,
    updateSettings,
    results,
    uploadAvatar,
    _state: state,
  }
}
