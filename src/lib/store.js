import { CATEGORIES, defaultEdition, defaultRubric } from '../content/edition.js'
import { createError } from './errors.js'
import { rankContestants } from './scoring.js'
import { CONTESTANT_LOGIN_FIELDS } from '../content/edition.js'
import { ageYears, lastPhoneDigits, normalEmail, phoneDigits } from './text.js'

function clone(v) {
  if (v == null) return v
  return JSON.parse(JSON.stringify(v))
}
function uid() { return crypto.randomUUID() }

export function emptyState() {
  return {
    users: [],
    profiles: [],
    contestants: [],
    payments: [],
    votes: [],
    scores: [],
    certificates: [],
    messages: [],
    news: [],
    faqs: [],
    partners: [],
    audit: [],
    rubric: defaultRubric(),
    edition: defaultEdition(),
    pages: {
      about: 'The Inter-Tertiary Writing Competition is a national contest for students of tertiary institutions in Nigeria.',
    },
  }
}

export function createStore(initial, { now = () => new Date() } = {}) {
  const state = clone(initial || emptyState())
  state.edition = { ...defaultEdition(), ...(state.edition || {}) }
  if (!state.rubric?.length) state.rubric = defaultRubric()
  if (!Array.isArray(state.messages)) state.messages = []
  if (!state.loginAttempts || typeof state.loginAttempts !== 'object') state.loginAttempts = {}
  let actorId = null
  const listeners = new Set()

  function iso() {
    const n = now()
    return (n instanceof Date ? n : new Date(n)).toISOString()
  }
  function emit(ev) {
    for (const fn of [...listeners]) {
      try { fn(ev) } catch (err) { console.error(err) }
    }
  }
  function actor() { return state.profiles.find((p) => p.id === actorId) || null }
  function userOf(id) { return state.users.find((u) => u.id === id) || null }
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
  function audit(action, detail) {
    state.audit.unshift({ id: uid(), actorId, action, detail, at: iso() })
  }
  function publicContestant(c) {
    const profile = state.profiles.find((p) => p.id === c.userId)
    const units = state.votes.filter((v) => v.contestantId === c.id && v.status === 'credited' && !v.removed)
      .reduce((s, v) => s + Number(v.units), 0)
    return {
      ...clone(c),
      fullName: profile?.fullName || '',
      institution: profile?.institution || '',
      state: profile?.state || '',
      department: profile?.department || '',
      level: profile?.level || '',
      bio: profile?.bio || '',
      voteUnits: units,
    }
  }

  function signUp(input) {
    const email = normalEmail(input.email)
    const fields = {}
    if (String(input.fullName || '').trim().length < 3) fields.fullName = 'Enter your full name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fields.email = 'Enter a valid email.'
    if (String(input.password || '').length < 8) fields.password = 'Use at least 8 characters.'
    if (phoneDigits(input.phone).length < 10) fields.phone = 'Enter a phone number.'
    if (!input.institution) fields.institution = 'Enter your institution.'
    if (!input.department) fields.department = 'Enter your department or course.'
    if (!input.level) fields.level = 'Choose your level.'
    if (!input.state) fields.state = 'Choose a state.'
    if (!CATEGORIES.some((c) => c.id === input.category)) fields.category = 'Choose a category.'
    if (String(input.title || '').trim().length < 2) fields.title = 'Give the entry a title.'
    const words = String(input.body || '').trim().split(/\s+/).filter(Boolean).length
    if (words < 20) fields.body = 'The entry needs at least 20 words. Official length limits are not fixed in the brief; the desk can set them.'
    if (!input.acceptRules || !input.acceptPrivacy) fields.consent = 'Accept the rules and the privacy notice.'
    const age = ageYears(input.dateOfBirth)
    if (age == null) fields.dateOfBirth = 'Enter your date of birth.'
    else if (age < 16) fields.dateOfBirth = 'Writers must be at least 16.'
    else if (age < 18) {
      if (String(input.guardianName || '').trim().length < 3) fields.guardianName = 'Enter a parent or guardian’s name.'
      if (phoneDigits(input.guardianPhone).length < 10) fields.guardianPhone = 'Enter the guardian’s phone number.'
      if (!input.guardianConsent) fields.guardianConsent = 'A parent or guardian must consent.'
    }
    if (!state.edition.registrationOpen) fields.form = 'Registration is closed.'
    if (Object.keys(fields).length) throw createError(fields.form || Object.values(fields)[0], 'VALIDATION', { fields })
    if (state.users.some((u) => u.email === email)) {
      throw createError('An account with this email already exists. Sign in instead.', 'DUPLICATE')
    }
    const id = uid()
    const stamp = iso()
    const seq = String(state.contestants.length + 1).padStart(4, '0')
    const code = `${state.edition.code}-${seq}`
    state.users.push({ id, email, password: String(input.password), emailConfirmed: true, createdAt: stamp })
    state.profiles.push({
      id, email, role: 'contestant', fullName: input.fullName.trim(), phone: input.phone.trim(),
      institution: input.institution.trim(), department: input.department.trim(), level: input.level,
      state: input.state, bio: String(input.bio || '').trim(), createdAt: stamp,
      dateOfBirth: input.dateOfBirth, guardianName: String(input.guardianName || '').trim(),
      guardianPhone: String(input.guardianPhone || '').trim(),
    })
    const contestant = {
      id: uid(), userId: id, code, slug: code.toLowerCase(), category: input.category,
      title: input.title.trim(), body: input.body, status: 'payment_pending',
      public: false, createdAt: stamp, paidAt: null,
    }
    state.contestants.push(contestant)
    const payment = {
      id: uid(), ref: `REG-${code}`, userId: id, contestantId: contestant.id,
      kind: 'registration', amount: state.edition.feeNaira, units: 0,
      status: 'pending', provider: 'demo', createdAt: stamp,
    }
    state.payments.push(payment)
    actorId = id
    audit('register', code)
    emit({ type: 'auth' })
    return current()
  }

  function signIn({ email, password }) {
    const user = state.users.find((u) => u.email === normalEmail(email))
    if (!user || user.password !== String(password)) throw createError('Email or password does not match.', 'AUTH')
    actorId = user.id
    audit('login', user.email)
    emit({ type: 'auth' })
    return current()
  }
  function signInContestant(input) {
    const code = String(input.code || '').trim().toUpperCase()
    const key = code || 'blank'
    const nowMs = Date.now()
    const attempt = state.loginAttempts[key] || { failures: 0, lockedUntil: 0 }
    if (attempt.lockedUntil > nowMs) throw createError('Too many tries. Wait 15 minutes and try again.', 'LOCKED')
    const fail = () => {
      attempt.failures += 1
      if (attempt.failures >= 8) {
        attempt.lockedUntil = nowMs + 15 * 60 * 1000
        attempt.failures = 0
      }
      state.loginAttempts[key] = attempt
      emit({ type: 'auth' })
      throw createError('Those details do not match a paid registration.', 'AUTH')
    }
    const contestant = state.contestants.find((c) => c.code.toUpperCase() === code)
    const profile = contestant && state.profiles.find((p) => p.id === contestant.userId)
    const record = contestant && profile ? { ...profile, code: contestant.code } : null
    const fieldsOk = record && CONTESTANT_LOGIN_FIELDS.every((field) => {
      if (field === 'code') return true
      if (field === 'phone') return lastPhoneDigits(record.phone) && lastPhoneDigits(record.phone) === lastPhoneDigits(input.phone)
      if (field === 'email') return normalEmail(record.email) === normalEmail(input.email)
      if (field === 'fullName') return record.fullName.trim().toLowerCase() === String(input.fullName || '').trim().toLowerCase()
      return false
    })
    const paid = contestant && contestant.paidAt && !['payment_pending', 'rejected', 'disqualified', 'withdrawn'].includes(contestant.status)
    if (!fieldsOk || !paid) fail()
    attempt.failures = 0
    attempt.lockedUntil = 0
    state.loginAttempts[key] = attempt
    actorId = contestant.userId
    audit('login.contestant', contestant.code)
    emit({ type: 'auth' })
    return current()
  }
  function signOut() { actorId = null; emit({ type: 'auth' }) }

  function current() {
    const p = actor()
    if (!p) return null
    const user = userOf(p.id)
    const contestant = state.contestants.find((c) => c.userId === p.id) || null
    return { ...clone(p), emailConfirmed: !!user?.emailConfirmed, contestant: clone(contestant) }
  }

  function confirmRegistrationPayment() {
    const me = requireActor()
    const c = state.contestants.find((x) => x.userId === me.id)
    if (!c) throw createError('No registration to pay.', 'NOT_FOUND')
    const pay = state.payments.find((p) => p.contestantId === c.id && p.kind === 'registration' && p.status === 'pending')
    if (!pay) throw createError('This registration is already paid.', 'VALIDATION')
    pay.status = 'successful'
    pay.provider = 'demo'
    pay.paidAt = iso()
    c.status = 'submitted'
    c.paidAt = pay.paidAt
    audit('payment.registration', pay.ref)
    emit({ type: 'profile' })
    return { payment: clone(pay), contestant: clone(c) }
  }

  function saveEntry(input) {
    const me = requireActor()
    if (!state.edition.submissionsOpen) throw createError('Submissions are closed.', 'CLOSED')
    const c = state.contestants.find((x) => x.userId === me.id)
    if (!c) throw createError('Register before you edit an entry.', 'NOT_FOUND')
    if (['published', 'disqualified', 'withdrawn'].includes(c.status)) throw createError('This entry is locked.', 'LOCKED')
    const fields = {}
    if (!CATEGORIES.some((cat) => cat.id === input.category)) fields.category = 'Choose a category.'
    if (String(input.title || '').trim().length < 2) fields.title = 'Give the entry a title.'
    const words = String(input.body || '').trim().split(/\s+/).filter(Boolean).length
    if (words < 20) fields.body = 'The entry needs at least 20 words.'
    if (Object.keys(fields).length) throw createError(Object.values(fields)[0], 'VALIDATION', { fields })
    c.category = input.category
    c.title = input.title.trim()
    c.body = input.body
    if (c.status !== 'payment_pending') c.status = 'submitted'
    c.public = false
    audit('entry.save', c.code)
    emit({ type: 'entry' })
    return publicContestant(c)
  }

  function purchaseVotes({ contestantId, units, buyerName, buyerEmail, ref: givenRef }) {
    const n = Number(units)
    if (!Number.isInteger(n) || n < 1 || n > 200) throw createError('Choose between 1 and 200 votes.', 'VALIDATION')
    if (!state.edition.votingOpen) throw createError('Voting is closed.', 'CLOSED')
    const c = state.contestants.find((x) => x.id === contestantId && x.public && x.status === 'published')
    if (!c) throw createError('This contestant is not open for votes.', 'NOT_FOUND')
    const email = normalEmail(buyerEmail)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw createError('Enter an email for the receipt.', 'VALIDATION')
    const ref = givenRef || `VOTE-${uid().slice(0, 8).toUpperCase()}`
    const existing = state.payments.find((p) => p.ref === ref && p.status === 'successful')
    if (existing) return { payment: clone(existing), duplicate: true }
    const pay = {
      id: uid(), ref, userId: actorId, contestantId, kind: 'voting',
      amount: n * Number(state.edition.voteUnitPrice), units: n,
      status: 'successful', provider: 'demo', buyerName: String(buyerName || '').trim(),
      buyerEmail: email, createdAt: iso(), paidAt: iso(),
    }
    state.payments.push(pay)
    state.votes.push({
      id: uid(), contestantId, paymentId: pay.id, units: n, ref, status: 'credited',
      removed: false, buyerEmail: email, createdAt: iso(),
    })
    audit('vote.credit', `${ref} · ${n}`)
    emit({ type: 'vote' })
    return { payment: clone(pay), duplicate: false }
  }

  function saveScore(input) {
    const me = requireActor()
    if (!['judge', 'admin'].includes(me.role)) throw createError('Judges only.', 'FORBIDDEN')
    if (state.edition.judgingLocked) throw createError('Judging is locked.', 'LOCKED')
    const c = state.contestants.find((x) => x.id === input.contestantId)
    if (!c || !['submitted', 'under_review', 'approved', 'published'].includes(c.status)) {
      throw createError('This entry is not open for scoring.', 'VALIDATION')
    }
    const marks = {}
    for (const r of state.rubric) {
      const n = Number(input.marks?.[r.key])
      if (!Number.isInteger(n) || n < 0 || n > r.max) throw createError(`Score ${r.label} from 0 to ${r.max}.`, 'VALIDATION')
      marks[r.key] = n
    }
    let row = state.scores.find((s) => s.contestantId === c.id && s.judgeId === me.id && !s.voided)
    if (row?.finalised) throw createError('This score is final. An admin must reopen it.', 'LOCKED')
    if (!row) {
      row = { id: uid(), contestantId: c.id, judgeId: me.id, voided: false, finalised: false }
      state.scores.push(row)
    }
    row.marks = marks
    row.comment = String(input.comment || '').trim().slice(0, 800)
    row.conflict = !!input.conflict
    row.updatedAt = iso()
    audit('score.save', c.code)
    emit({ type: 'score' })
    return clone(row)
  }

  function setContestantStatus(id, status) {
    requireAdmin()
    const allowed = ['submitted', 'under_review', 'approved', 'published', 'rejected', 'correction', 'disqualified', 'withdrawn', 'payment_pending']
    if (!allowed.includes(status)) throw createError('Unknown status.', 'VALIDATION')
    const c = state.contestants.find((x) => x.id === id)
    if (!c) throw createError('Contestant not found.', 'NOT_FOUND')
    if (status === 'published' && !c.paidAt) throw createError('Publish only after a verified payment.', 'VALIDATION')
    c.status = status
    c.public = status === 'published'
    audit('contestant.status', `${c.code} → ${status}`)
    emit({ type: 'entry' })
    return publicContestant(c)
  }

  function updateEdition(patch) {
    requireAdmin()
    const next = { ...state.edition, ...patch }
    const j = Number(next.judgeWeight)
    const v = Number(next.voteWeight)
    if (Math.abs(j + v - 1) > 0.001) throw createError('Judge and vote weights must add up to 1.', 'VALIDATION')
    next.feeNaira = Number(next.feeNaira)
    next.voteUnitPrice = Number(next.voteUnitPrice)
    if (next.feeNaira < 0 || next.voteUnitPrice < 0) throw createError('Fees cannot be negative.', 'VALIDATION')
    if (!['leader', 'pool'].includes(next.voteMethod)) throw createError('Unknown vote method.', 'VALIDATION')
    state.edition = next
    audit('edition.update', next.code)
    emit({ type: 'settings' })
    return clone(next)
  }

  function issueCertificate({ userId, award }) {
    const me = requireAdmin()
    const profile = state.profiles.find((p) => p.id === userId)
    if (!profile) throw createError('Person not found.', 'NOT_FOUND')
    const code = `${state.edition.code}-CERT-${uid().slice(0, 6).toUpperCase()}`
    const row = {
      id: uid(), code, userId, award: award.trim(), edition: state.edition.code,
      name: profile.fullName, issuedAt: iso(), revoked: false, issuedBy: me.id,
    }
    state.certificates.push(row)
    audit('certificate.issue', code)
    emit({ type: 'profile' })
    return clone(row)
  }

  return {
    dump() { return clone(state) },
    replaceState(next) {
      Object.assign(state, clone(next))
      state.edition = { ...defaultEdition(), ...(state.edition || {}) }
      emit({ type: 'hydrate' })
    },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
    setActor(id) { actorId = id || null },
    current,
    signUp,
    signIn,
    signInContestant,
    signOut,
    getSettings() { return clone(state.edition) },
    edition() { return clone(state.edition) },
    rubric() { return clone(state.rubric) },
    stats() {
      const paid = state.contestants.filter((c) => c.paidAt).length
      const publicOnes = state.contestants.filter((c) => c.public)
      const voteUnits = state.votes.filter((v) => v.status === 'credited' && !v.removed).reduce((s, v) => s + v.units, 0)
      return {
        writers: state.profiles.filter((p) => p.role === 'contestant').length,
        entries: publicOnes.length,
        votes: voteUnits,
        paid,
        pending: state.contestants.filter((c) => c.status === 'submitted').length,
      }
    },
    listPublic() {
      return state.contestants.filter((c) => c.public).map(publicContestant)
        .sort((a, b) => b.voteUnits - a.voteUnits || a.fullName.localeCompare(b.fullName))
    },
    getByCode(code) {
      const c = state.contestants.find((x) => x.code.toLowerCase() === String(code || '').toLowerCase() || x.slug === String(code || '').toLowerCase())
      if (!c) return null
      const me = actor()
      const can = c.public || (me && (me.id === c.userId || me.role === 'admin' || me.role === 'judge'))
      if (!can) return null
      return publicContestant(c)
    },
    dashboard() {
      const me = requireActor()
      const contestant = state.contestants.find((c) => c.userId === me.id) || null
      const payments = state.payments.filter((p) => p.userId === me.id)
      const certificates = state.certificates.filter((c) => c.userId === me.id && !c.revoked)
      const row = contestant ? publicContestant(contestant) : null
      return { profile: current(), contestant: row, entry: row, payments: clone(payments), certificates: clone(certificates), edition: clone(state.edition) }
    },
    confirmRegistrationPayment,
    saveEntry,
    purchaseVotes,
    judgeQueue() {
      const me = requireActor()
      if (!['judge', 'admin'].includes(me.role)) throw createError('Judges only.', 'FORBIDDEN')
      return state.contestants
        .filter((c) => ['submitted', 'under_review', 'approved', 'published'].includes(c.status))
        .map((c) => ({
          ...publicContestant(c),
          myScore: clone(state.scores.find((s) => s.contestantId === c.id && s.judgeId === me.id && !s.voided) || null),
        }))
        .sort((a, b) => Number(!!a.myScore) - Number(!!b.myScore) || a.fullName.localeCompare(b.fullName))
    },
    saveScore,
    finaliseMyScores() {
      const me = requireActor()
      if (me.role !== 'judge' && me.role !== 'admin') throw createError('Judges only.', 'FORBIDDEN')
      for (const s of state.scores) if (s.judgeId === me.id && !s.voided) s.finalised = true
      audit('score.finalise', me.email)
      emit({ type: 'score' })
    },
    adminPeople() {
      requireAdmin()
      return state.profiles.map((p) => ({ ...clone(p), contestant: clone(state.contestants.find((c) => c.userId === p.id) || null) }))
    },
    adminPayments() { requireAdmin(); return clone(state.payments) },
    adminVotes() { requireAdmin(); return clone(state.votes) },
    setContestantStatus,
    setRole(id, role) {
      requireAdmin()
      if (!['contestant', 'judge', 'admin', 'voter'].includes(role)) throw createError('Unknown role.', 'VALIDATION')
      const p = state.profiles.find((x) => x.id === id)
      if (!p) throw createError('Person not found.', 'NOT_FOUND')
      p.role = role
      audit('role', `${p.email} → ${role}`)
      emit({ type: 'profile' })
    },
    updateEdition,
    setRubric(rows) {
      requireAdmin()
      if (!Array.isArray(rows) || rows.length < 1) throw createError('Add at least one criterion.', 'VALIDATION')
      state.rubric = rows.map((r) => ({ key: r.key, label: r.label, max: Number(r.max) }))
      audit('rubric', `${rows.length} criteria`)
      emit({ type: 'settings' })
      return clone(state.rubric)
    },
    adjustVotes({ contestantId, units, reason }) {
      requireAdmin()
      if (!String(reason || '').trim()) throw createError('A vote adjustment needs a reason.', 'VALIDATION')
      const n = Number(units)
      if (!Number.isInteger(n) || n === 0) throw createError('Enter a whole number of votes to add or remove.', 'VALIDATION')
      state.votes.push({
        id: uid(), contestantId, units: n, status: 'credited', removed: false,
        adjustment: true, reason: reason.trim(), createdAt: iso(), ref: `ADJ-${uid().slice(0, 6)}`,
      })
      audit('vote.adjust', reason.trim())
      emit({ type: 'vote' })
    },
    removeVote(id, reason) {
      requireAdmin()
      const v = state.votes.find((x) => x.id === id)
      if (!v || v.removed) throw createError('Vote not found.', 'NOT_FOUND')
      if (!String(reason || '').trim()) throw createError('Add a reason.', 'VALIDATION')
      v.removed = true
      v.removalReason = reason.trim()
      audit('vote.remove', reason.trim())
      emit({ type: 'vote' })
    },
    results(preview = false) {
      const admin = actor()?.role === 'admin'
      if (!state.edition.resultsPublished && !(preview && admin)) return { published: false, rows: [] }
      const rows = rankContestants(
        state.contestants.filter((c) => c.public).map(publicContestant),
        state.scores,
        state.votes,
        state.edition,
        state.rubric,
      )
      return { published: state.edition.resultsPublished, rows, method: state.edition.voteMethod }
    },
    issueCertificate,
    revokeCertificate(code) {
      requireAdmin()
      const row = state.certificates.find((c) => c.code === code)
      if (!row) throw createError('Certificate not found.', 'NOT_FOUND')
      row.revoked = true
      audit('certificate.revoke', code)
    },
    verifyCertificate(code) {
      const row = state.certificates.find((c) => c.code.toLowerCase() === String(code || '').toLowerCase())
      if (!row || row.revoked) return null
      return { code: row.code, name: row.name, award: row.award, edition: row.edition, issuedAt: row.issuedAt }
    },
    news() { return clone(state.news.filter((n) => n.status === 'published')) },
    faqs() { return clone(state.faqs) },
    partners() { return clone(state.partners) },
    auditLog() { requireAdmin(); return clone(state.audit) },
    savePage(key, text) {
      requireAdmin()
      state.pages[key] = text
      audit('cms', key)
      emit({ type: 'settings' })
    },
    page(key) { return state.pages[key] || '' },
    sendMessage({ name, email, message }) {
      const cleanEmail = normalEmail(email)
      if (String(name || '').trim().length < 2) throw createError('Enter your name.', 'VALIDATION')
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw createError('Enter a valid email.', 'VALIDATION')
      if (String(message || '').trim().length < 8) throw createError('Write a short message.', 'VALIDATION')
      const row = { id: uid(), name: name.trim(), email: cleanEmail, message: message.trim(), createdAt: iso(), read: false }
      state.messages.unshift(row)
      audit('message', cleanEmail)
      emit({ type: 'message' })
      return clone(row)
    },
    listMessages() { requireAdmin(); return clone(state.messages) },
    requestPasswordReset(email) {
      const user = state.users.find((u) => u.email === normalEmail(email))
      if (!user) return { sent: true }
      user.resetToken = uid()
      emit({ type: 'profile' })
      return { sent: true, demoToken: user.resetToken }
    },
    updatePassword({ token, password }) {
      if (String(password || '').length < 8) throw createError('Use at least 8 characters.', 'VALIDATION')
      const user = state.users.find((u) => u.resetToken && u.resetToken === token)
      if (!user) throw createError('This reset link is not valid.', 'AUTH')
      user.password = String(password)
      user.resetToken = null
      emit({ type: 'auth' })
      return { updated: true }
    },
    addNews(post) {
      requireAdmin()
      state.news.unshift({ id: uid(), slug: post.slug, title: post.title, body: post.body, status: post.status || 'published', publishedAt: iso() })
      audit('news', post.title)
    },
  }
}
