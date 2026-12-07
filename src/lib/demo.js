import { createStore } from './store.js'
import { buildSeed } from './seed.js'
import { deviceId } from './device.js'

const STATE_KEY = 'iwc-demo-v1'
const SESSION_KEY = 'iwc-demo-session'

function readState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STATE_KEY) || 'null')
    if (raw && Array.isArray(raw.entries) && Array.isArray(raw.users)) return raw
  } catch {
    /* fresh seed */
  }
  return null
}

export function createDemoApi() {
  const store = createStore(readState() || buildSeed())
  const listeners = new Set()
  const emit = (ev) => {
    for (const fn of [...listeners]) {
      try { fn(ev) } catch (err) { console.error(err) }
    }
  }
  store.subscribe((ev) => {
    try { localStorage.setItem(STATE_KEY, JSON.stringify(store.dump())) } catch { /* private mode */ }
    emit(ev)
  })
  const existing = localStorage.getItem(SESSION_KEY)
  if (existing) store.setActor(existing)
  if (!readState()) {
    try { localStorage.setItem(STATE_KEY, JSON.stringify(store.dump())) } catch { /* private mode */ }
  }

  window.addEventListener('storage', (e) => {
    if (e.key === STATE_KEY && e.newValue) {
      try { store.replaceState(JSON.parse(e.newValue)) } catch { /* ignore */ }
    }
    if (e.key === SESSION_KEY) {
      store.setActor(e.newValue || null)
      emit({ type: 'auth' })
    }
  })

  function remember(user) {
    if (user?.id) localStorage.setItem(SESSION_KEY, user.id)
    else localStorage.removeItem(SESSION_KEY)
  }

  return {
    mode: 'demo',
    async init() {},
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    async signUp(input) {
      const user = store.signUp(input)
      remember(user)
      return { user, needsConfirmation: false }
    },
    async signIn(input) {
      const user = store.signIn(input)
      remember(user)
      return { user }
    },
    async signOut() {
      remember(null)
      store.signOut()
    },
    async currentUser() { return store.current() },
    async becomeContestant(input) { return store.becomeContestant(input) },
    async getSettings() { return store.getSettings() },
    async stats() { return store.stats() },
    async listPublished() { return store.listPublished() },
    async getByCode(code) { return store.getByCode(code) },
    async myVoteIds() { return store.myVoteIds() },
    async dashboard() { return store.dashboard() },
    async saveEntry(input) { return store.saveEntry(input) },
    async vote(entryId) {
      return store.vote(entryId, { clientHint: deviceId(), userAgent: navigator.userAgent })
    },
    async judgeQueue() { return store.judgeQueue() },
    async saveScore(input) { return store.saveScore(input) },
    async adminContestants() { return store.adminContestants() },
    async adminEntries() { return store.adminEntries() },
    async adminVotes() { return store.adminVotes() },
    async setRole(id, role) { return store.setRole(id, role) },
    async setBanned(id, banned) { return store.setBanned(id, banned) },
    async setEntryStatus(id, status) { return store.setEntryStatus(id, status) },
    async removeVote(id, reason) { return store.removeVote(id, reason) },
    async updateSettings(patch) { return store.updateSettings(patch) },
    async results(opts) { return store.results(opts || {}) },
    async uploadAvatar(file) {
      const dataUrl = await readFile(file)
      return store.uploadAvatar(dataUrl)
    },
  }
}

function readFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type)) {
      reject(new Error('Use a JPEG, PNG, or WebP photo.'))
      return
    }
    if (file.size > 400 * 1024) {
      reject(new Error('Use a photo under 400KB so it loads quickly on a phone.'))
      return
    }
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Could not read that photo.'))
    reader.readAsDataURL(file)
  })
}
