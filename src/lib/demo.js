import { createStore } from './store.js'
import { buildSeed } from './seed.js'

const STATE_KEY = 'iwc-demo-v2'
const SESSION_KEY = 'iwc-demo-session'

function readState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STATE_KEY) || 'null')
    if (raw && Array.isArray(raw.contestants) && Array.isArray(raw.users)) return raw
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
    async signInContestant(input) {
      const user = store.signInContestant(input)
      remember(user)
      return { user }
    },
    async signOut() {
      remember(null)
      store.signOut()
    },
    async currentUser() { return store.current() },
    async getSettings() { return store.getSettings() },
    async edition() { return store.edition() },
    async rubric() { return store.rubric() },
    async stats() { return store.stats() },
    async listPublic() { return store.listPublic() },
    async getByCode(code) { return store.getByCode(code) },
    async dashboard() { return store.dashboard() },
    async confirmRegistrationPayment(ref) { return store.confirmRegistrationPayment(ref) },
    async saveEntry(input) { return store.saveEntry(input) },
    async purchaseVotes(input) { return store.purchaseVotes(input) },
    async startCheckout(input) {
      const ref = input.reference || `DEMO-${crypto.randomUUID().slice(0, 8).toUpperCase()}`
      return { demo: true, reference: ref, authorizationUrl: null, kind: input.kind }
    },
    async verifyCheckout(reference) {
      const pay = store.dump().payments.find((p) => p.ref === reference)
      return { ok: pay?.status === 'successful', reference }
    },
    async sendMessage(input) { return store.sendMessage(input) },
    async listMessages() { return store.listMessages() },
    async requestPasswordReset(email) { return store.requestPasswordReset(email) },
    async updatePassword(input) { return store.updatePassword(input) },
    async judgeQueue() { return store.judgeQueue() },
    async saveScore(input) { return store.saveScore(input) },
    async finaliseMyScores() { return store.finaliseMyScores() },
    async adminPeople() { return store.adminPeople() },
    async adminPayments() { return store.adminPayments() },
    async adminVotes() { return store.adminVotes() },
    async setRole(id, role) { return store.setRole(id, role) },
    async setContestantStatus(id, status) { return store.setContestantStatus(id, status) },
    async updateEdition(patch) { return store.updateEdition(patch) },
    async setRubric(rows) { return store.setRubric(rows) },
    async adjustVotes(input) { return store.adjustVotes(input) },
    async removeVote(id, reason) { return store.removeVote(id, reason) },
    async results(opts) { return store.results(!!opts?.preview) },
    async issueCertificate(input) { return store.issueCertificate(input) },
    async verifyCertificate(code) { return store.verifyCertificate(code) },
    async news() { return store.news() },
    async faqs() { return store.faqs() },
    async partners() { return store.partners() },
    async auditLog() { return store.auditLog() },
    async page(key) { return store.page(key) },
    async savePage(key, text) { return store.savePage(key, text) },
    async addNews(post) { return store.addNews(post) },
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
