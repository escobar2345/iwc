import assert from 'node:assert/strict'
import test from 'node:test'
import { buildSeed } from '../src/lib/seed.js'
import { createStore, emptyState } from '../src/lib/store.js'
import { rankContestants } from '../src/lib/scoring.js'
import { defaultRubric } from '../src/content/edition.js'

const form = {
  fullName: 'Amaka Obi', email: 'amaka@test.dev', password: 'password1', phone: '+2348011122233',
  institution: 'University of Port Harcourt', department: 'English', level: '200', state: 'Rivers',
  category: 'poetry', title: 'A Margin', body: Array.from({ length: 30 }, () => 'word').join(' '),
  acceptRules: true, acceptPrivacy: true, dateOfBirth: '2004-03-12',
}

test('seed uses IWC27 weights and paid votes', () => {
  const state = buildSeed()
  assert.equal(state.edition.code, 'IWC27')
  assert.equal(state.edition.judgeWeight, 0.6)
  assert.equal(state.edition.feeNaira, 3000)
  const ranked = rankContestants(
    state.contestants.filter((c) => c.public).map((c) => ({ ...c, fullName: c.userId })),
    state.scores,
    state.votes,
    state.edition,
    state.rubric,
  )
  const ada = ranked.find((r) => r.code === 'IWC27-0001')
  assert.equal(ada.voteUnits, 48)
  assert.ok(ada.final > 0)
})

test('registration payment then admin publish, and the same webhook is not credited twice', () => {
  const store = createStore(buildSeed())
  store.signUp(form)
  assert.equal(store.dashboard().contestant.status, 'payment_pending')
  store.confirmRegistrationPayment()
  const id = store.dashboard().contestant.id
  const code = store.dashboard().contestant.code
  assert.equal(store.dashboard().contestant.status, 'submitted')
  store.signIn({ email: 'admin@iwc.demo', password: 'demo1234' })
  store.setContestantStatus(id, 'published')
  store.signOut()
  const bought = store.purchaseVotes({ contestantId: id, units: 3, buyerName: 'Seyi', buyerEmail: 'seyi@test.dev', ref: 'VOTE-ONCE' })
  assert.equal(bought.duplicate, false)
  const again = store.purchaseVotes({ contestantId: id, units: 3, buyerName: 'Seyi', buyerEmail: 'seyi@test.dev', ref: 'VOTE-ONCE' })
  assert.equal(again.duplicate, true)
  assert.equal(store.getByCode(code).voteUnits, 3)
})

test('rubric weights must sum to 1', () => {
  const store = createStore(buildSeed())
  store.setActor('admin')
  assert.throws(() => store.updateEdition({ judgeWeight: 0.5, voteWeight: 0.4 }), /add up to 1/)
})

test('provisional rubric is four criteria totalling 100', () => {
  const rubric = defaultRubric()
  assert.equal(rubric.reduce((s, r) => s + r.max, 0), 100)
})

test('under 16 is refused and 16 needs a guardian', () => {
  const store = createStore(buildSeed())
  assert.throws(() => store.signUp({ ...form, email: 'young@test.dev', dateOfBirth: '2015-01-01' }), /at least 16/)
  assert.throws(() => store.signUp({ ...form, email: 'teen@test.dev', dateOfBirth: '2010-06-01' }), /guardian/i)
  store.signUp({ ...form, email: 'teen@test.dev', dateOfBirth: '2010-06-01', guardianName: 'Ngozi Obi', guardianPhone: '+2348011100000', guardianConsent: true })
  assert.equal(store.dashboard().contestant.status, 'payment_pending')
})

test('save entry uses the four categories and a reactive edition patch can be saved', () => {
  const store = createStore(buildSeed())
  store.signUp(form)
  const saved = store.saveEntry({ category: 'essay', title: 'A Longer Margin', body: Array.from({ length: 30 }, () => 'word').join(' ') })
  assert.equal(saved.category, 'essay')
  assert.equal(saved.status, 'payment_pending')
  store.signIn({ email: 'admin@iwc.demo', password: 'demo1234' })
  const edition = store.edition()
  const proxy = new Proxy({ ...edition, prizes: edition.prizes.map((p) => ({ ...p })), theme: 'Ink and Infinity' }, {})
  const next = store.updateEdition(proxy)
  assert.equal(next.theme, 'Ink and Infinity')
  assert.equal(next.submissionsOpen, true)
})

test('the same vote reference is not credited twice', () => {
  const store = createStore(buildSeed())
  const id = store.getByCode('IWC27-0001').id
  const first = store.purchaseVotes({ contestantId: id, units: 2, buyerName: 'Seyi', buyerEmail: 'seyi@test.dev', ref: 'PSK-REF' })
  const again = store.purchaseVotes({ contestantId: id, units: 2, buyerName: 'Seyi', buyerEmail: 'seyi@test.dev', ref: 'PSK-REF' })
  assert.equal(first.duplicate, false)
  assert.equal(again.duplicate, true)
  assert.equal(store.getByCode('IWC27-0001').voteUnits, 50)
})
