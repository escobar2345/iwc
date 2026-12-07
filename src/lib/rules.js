import { LIMITS, RATE } from './limits.js'
import { countLines, countWords, isDisposableEmail, normalEmail, phoneDigits } from './text.js'
import { STATES } from '../content/states.js'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateReader(input) {
  const errors = {}
  const email = normalEmail(input.email)
  const name = String(input.fullName || '').trim()
  const password = String(input.password || '')
  if (name.length < 3) errors.fullName = 'Enter your name.'
  if (!EMAIL.test(email)) errors.email = 'Enter a valid email address.'
  else if (isDisposableEmail(email)) errors.email = 'Use a permanent email address. Temporary inboxes cannot register.'
  if (password.length < 8) errors.password = 'Use at least 8 characters.'
  return errors
}

export function validateContestant(input, { registrationOpen = true } = {}) {
  const errors = validateReader(input)
  if (!registrationOpen) errors.form = 'Registration is closed.'
  const pen = String(input.penName || '').trim()
  const phone = phoneDigits(input.phone)
  const age = Number(input.age)
  const bio = String(input.bio || '').trim()
  if (pen.length < 2) errors.penName = 'Choose a pen name. This is what readers see.'
  if (pen.length > 60) errors.penName = 'Keep the pen name under 60 characters.'
  if (phone.length < 10) errors.phone = 'Enter a phone number we can reach, including the country code.'
  if (!STATES.includes(input.state)) errors.state = 'Choose a state.'
  if (!Number.isInteger(age) || age < LIMITS.minAge || age > 100) {
    errors.age = 'You need to be at least 16 to enter.'
  } else if (age < LIMITS.guardianAge) {
    if (String(input.guardianName || '').trim().length < 3) {
      errors.guardianName = 'Enter a parent or guardian’s name.'
    }
    if (!input.guardianConsent) errors.guardianConsent = 'A parent or guardian has to consent.'
  }
  if (bio.length > LIMITS.bio) errors.bio = `Keep the bio under ${LIMITS.bio} characters.`
  if (!input.acceptRules || !input.acceptOriginal || !input.acceptPublic) {
    errors.consent = 'Accept the rules, the originality promise, and public display of your entry.'
  }
  return errors
}

export function validateDraft(input) {
  const errors = {}
  const title = String(input.title || '')
  const inspiration = String(input.inspiration || '')
  const body = String(input.body || '')
  if (title.trim().length > LIMITS.title) errors.title = `Keep the title under ${LIMITS.title} characters.`
  if (inspiration.trim().length > LIMITS.inspiration) errors.inspiration = `Keep that under ${LIMITS.inspiration} characters.`
  if (body.length > LIMITS.bodyChars) errors.body = 'This is longer than the form can hold.'
  if (input.category && input.category !== 'poem' && input.category !== 'story') {
    errors.category = 'Choose poetry or short story.'
  }
  return errors
}

export function validateEntry(input) {
  const errors = {}
  const title = String(input.title || '').trim()
  const inspiration = String(input.inspiration || '').trim()
  const body = String(input.body || '').trim()
  const category = input.category
  if (title.length < 2) errors.title = 'Give the entry a title.'
  else if (title.length > LIMITS.title) errors.title = `Keep the title under ${LIMITS.title} characters.`
  if (!inspiration) errors.inspiration = 'Name the text this piece speaks to.'
  else if (inspiration.length > LIMITS.inspiration) errors.inspiration = `Keep that under ${LIMITS.inspiration} characters.`
  if (category !== 'poem' && category !== 'story') errors.category = 'Choose poetry or short story.'
  if (body.length > LIMITS.bodyChars) errors.body = 'This is longer than the form can hold.'
  const words = countWords(body)
  const lines = countLines(body)
  if (!errors.body && category === 'poem') {
    if (words < LIMITS.poem.minWords) errors.body = `A poem needs at least ${LIMITS.poem.minWords} words.`
    else if (words > LIMITS.poem.maxWords) errors.body = `Poems are limited to ${LIMITS.poem.maxWords} words.`
    else if (lines > LIMITS.poem.maxLines) errors.body = `Poems are limited to ${LIMITS.poem.maxLines} lines.`
  }
  if (!errors.body && category === 'story') {
    if (words < LIMITS.story.minWords) errors.body = `Short stories need at least ${LIMITS.story.minWords} words. This one has ${words}.`
    else if (words > LIMITS.story.maxWords) errors.body = `Short stories are limited to ${LIMITS.story.maxWords.toLocaleString('en-GB')} words. This one has ${words}.`
  }
  if (!input.original) errors.original = 'Confirm this writing is your own.'
  return { errors, words, lines }
}

/**
 * Voting rule (also enforced in SQL):
 * A signed-in reader may vote once per entry, for as many entries as they like.
 * They cannot vote for their own entry. Email must be confirmed. Disposable
 * inboxes are rejected. A removed vote cannot be recast. At most
 * `maxVotesPer10Min` votes in any 10-minute window.
 */
export function assessVote({ settings, entry, voterProfile, voterUser, existingVote, recentCount }) {
  if (!voterProfile) return { ok: false, code: 'AUTH', message: 'Sign in to vote.' }
  if (voterProfile.banned) {
    return { ok: false, code: 'FORBIDDEN', message: 'This account cannot vote. Contact the organisers if that is a mistake.' }
  }
  if (!settings?.votingOpen) return { ok: false, code: 'CLOSED', message: 'Voting is closed.' }
  if (settings.requireConfirmedEmail && voterUser && !voterUser.emailConfirmed) {
    return { ok: false, code: 'CONFIRM', message: 'Confirm your email before voting. Check your inbox for the link.' }
  }
  if (isDisposableEmail(voterProfile.email)) {
    return { ok: false, code: 'DISPOSABLE', message: 'Use a permanent email address to vote.' }
  }
  if (!entry || entry.status !== 'published') {
    return { ok: false, code: 'NOT_FOUND', message: 'This entry is not open for votes.' }
  }
  if (entry.authorId === voterProfile.id) {
    return { ok: false, code: 'SELF', message: 'You cannot vote for your own entry.' }
  }
  if (existingVote && !existingVote.removedAt) {
    return { ok: false, code: 'DUPLICATE', message: 'You have already voted for this entry.' }
  }
  if (existingVote && existingVote.removedAt) {
    return { ok: false, code: 'REMOVED', message: 'A previous vote on this entry was removed and cannot be recast.' }
  }
  const cap = settings.maxVotesPer10Min ?? RATE.maxVotesPer10Min
  if (recentCount >= cap) {
    return { ok: false, code: 'RATE', message: 'Too many votes in a short time. Wait a few minutes and try again.' }
  }
  return { ok: true }
}

export function flagsForVote(vote, { votes, profiles }) {
  const flags = []
  const voter = profiles.find((p) => p.id === vote.voterId)
  if (voter) {
    const age = new Date(vote.createdAt).getTime() - new Date(voter.createdAt).getTime()
    if (age >= 0 && age < RATE.freshAccountMs) flags.push('Fresh account')
    if (isDisposableEmail(voter.email)) flags.push('Disposable email')
  }
  const t = new Date(vote.createdAt).getTime()
  const burst = votes.filter((v) => {
    if (v.removedAt || v.voterId !== vote.voterId) return false
    return Math.abs(new Date(v.createdAt).getTime() - t) <= RATE.burstWindowMs
  })
  if (burst.length >= RATE.burstCount) flags.push('Burst voting')
  if (vote.clientHint) {
    const ids = new Set(
      votes.filter((v) => !v.removedAt && v.clientHint === vote.clientHint).map((v) => v.voterId),
    )
    if (ids.size >= RATE.sharedDeviceAccounts) flags.push('Shared device')
  }
  return flags
}

export function judgeAverage(score) {
  return (Number(score.craft) + Number(score.originality) + Number(score.theme) + Number(score.language)) / 4
}

export function rankCategory(entries, scores, settings) {
  const maxVotes = entries.reduce((m, e) => Math.max(m, e.voteCount || 0), 0)
  const voteWeight = Number(settings.voteWeight)
  const judgeWeight = Number(settings.judgeWeight)
  return entries
    .map((e) => {
      const mine = scores.filter((s) => s.entryId === e.id)
      const judgeAvg = mine.length
        ? mine.reduce((a, s) => a + judgeAverage(s), 0) / mine.length
        : null
      const votePoints = maxVotes > 0 ? (e.voteCount / maxVotes) * 100 : 0
      const judgePoints = judgeAvg == null ? null : (judgeAvg / 10) * 100
      const combined = judgePoints == null ? null : votePoints * voteWeight + judgePoints * judgeWeight
      return {
        ...e,
        judgeAvg,
        judgeCount: mine.length,
        votePoints,
        judgePoints,
        combined,
      }
    })
    .sort((a, b) => {
      if (a.combined == null && b.combined == null) {
        return b.voteCount - a.voteCount || a.title.localeCompare(b.title)
      }
      if (a.combined == null) return 1
      if (b.combined == null) return -1
      return b.combined - a.combined || b.voteCount - a.voteCount || a.title.localeCompare(b.title)
    })
}
