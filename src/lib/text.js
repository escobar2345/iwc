import { DISPOSABLE_DOMAINS } from './limits.js'

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const DISPOSABLE = new Set(DISPOSABLE_DOMAINS)

export function countWords(text) {
  const m = String(text || '').trim().match(/\S+/g)
  return m ? m.length : 0
}

export function countLines(text) {
  const t = String(text || '').trim()
  if (!t) return 0
  return t.split('\n').length
}

export function excerpt(body, n = 180) {
  const flat = String(body || '').replace(/\s+/g, ' ').trim()
  if (flat.length <= n) return flat
  const cut = flat.slice(0, n)
  const tidy = cut.replace(/\s+\S*$/, '')
  return `${tidy || cut}…`
}

export function initials(name) {
  const parts = String(name || 'IWC').trim().split(/\s+/).slice(0, 2)
  const out = parts.map((p) => p[0]?.toUpperCase() || '').join('')
  return out || 'IW'
}

export function lastPhoneDigits(value) {
  const digits = phoneDigits(value)
  return digits.length >= 10 ? digits.slice(-10) : ''
}

export function ageYears(dateOfBirth, now = new Date()) {
  const dob = new Date(`${dateOfBirth}T00:00:00`)
  if (!dateOfBirth || Number.isNaN(dob.getTime())) return null
  let age = now.getFullYear() - dob.getFullYear()
  const month = now.getMonth() - dob.getMonth()
  if (month < 0 || (month === 0 && now.getDate() < dob.getDate())) age -= 1
  return age
}

export function categoryLabel(category) {
  return {
    poetry: 'Poetry',
    poem: 'Poetry',
    essay: 'Essay',
    fiction: 'Short Story Fiction',
    nonfiction: 'Short Story Non-fiction',
    story: 'Short story',
  }[category] || 'Entry'
}

export function statusLabel(status) {
  return {
    draft: 'Draft',
    submitted: 'With the judges',
    published: 'Public',
    hidden: 'Hidden',
    disqualified: 'Disqualified',
  }[status] || status
}

export function writerName(entry) {
  if (!entry) return 'Writer'
  if (entry.authorPublicName && entry.authorPenName && entry.authorPublicName !== entry.authorPenName) {
    return `${entry.authorPublicName} (${entry.authorPenName})`
  }
  return entry.authorPublicName || entry.authorPenName || 'Writer'
}

export function makeCode(existing) {
  const taken = existing instanceof Set ? existing : new Set(existing || [])
  for (let n = 0; n < 30; n++) {
    let code = ''
    const bytes = crypto.getRandomValues(new Uint8Array(6))
    for (const b of bytes) code += ALPHABET[b % ALPHABET.length]
    if (!taken.has(code)) return code
  }
  throw new Error('Could not generate an entry code')
}

export function normalEmail(email) {
  return String(email || '').trim().toLowerCase()
}

export function phoneDigits(phone) {
  return String(phone || '').replace(/\D/g, '')
}

export function isDisposableEmail(email) {
  const domain = normalEmail(email).split('@')[1] || ''
  return DISPOSABLE.has(domain)
}

export function shareText(entry) {
  const who = entry?.authorPenName || 'a writer'
  return `Please vote for “${entry?.title || 'my entry'}” by ${who} in IWC27, the Inter-Tertiary Writing Competition.`
}

export function entryPath(code) {
  return `/e/${code}`
}
