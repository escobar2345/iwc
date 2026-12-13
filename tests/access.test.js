import assert from 'node:assert/strict'
import test from 'node:test'
import { staffRedirect } from '../src/lib/access.js'
import { CONTESTANT_LOGIN_FIELDS } from '../src/content/edition.js'
import { buildSeed } from '../src/lib/seed.js'
import { createStore } from '../src/lib/store.js'

test('staff desks send everyone else to sign in', () => {
  assert.equal(staffRedirect(null, 'admin', '/admin')?.name, 'login')
  assert.equal(staffRedirect({ role: 'contestant' }, 'admin', '/admin')?.query.as, 'admin')
  assert.equal(staffRedirect({ role: 'judge' }, 'admin', '/admin')?.query.as, 'admin')
  assert.equal(staffRedirect({ role: 'admin' }, 'admin', '/admin'), null)
  assert.equal(staffRedirect({ role: 'contestant' }, 'judge', '/judge')?.query.as, 'judge')
  assert.equal(staffRedirect({ role: 'admin' }, 'judge', '/judge'), null)
  assert.equal(staffRedirect({ role: 'judge' }, 'judge', '/judge'), null)
})

test('contestant login matches code and phone, and locks after repeated failures', () => {
  assert.deepEqual(CONTESTANT_LOGIN_FIELDS, ['code', 'phone'])
  const store = createStore(buildSeed())
  const user = store.signInContestant({ code: 'iwc27-0001', phone: '08030000001' })
  assert.equal(user.role, 'contestant')
  assert.equal(user.contestant.code, 'IWC27-0001')
  store.signOut()
  assert.throws(() => store.signInContestant({ code: 'IWC27-0001', phone: '08030000009' }), /do not match/)
  for (let i = 0; i < 7; i++) {
    assert.throws(() => store.signInContestant({ code: 'IWC27-0001', phone: '0000000000' }), /do not match/)
  }
  assert.throws(() => store.signInContestant({ code: 'IWC27-0001', phone: '08030000001' }), /15 minutes/)
})

test('an unpaid registration cannot use contestant login', () => {
  const store = createStore(buildSeed())
  store.signUp({
    fullName: 'New Writer', email: 'new@test.dev', password: 'password1', phone: '+2348011122299',
    institution: 'UNN', department: 'English', level: '100', state: 'Enugu', category: 'poetry',
    title: 'A Fresh Page', body: Array.from({ length: 24 }, () => 'word').join(' '),
    acceptRules: true, acceptPrivacy: true, dateOfBirth: '2002-01-01',
  })
  const code = store.dashboard().contestant.code
  store.signOut()
  assert.throws(() => store.signInContestant({ code, phone: '08011122299' }), /do not match/)
})

test('votes at ₦200 credit only the chosen contestant and ignore a repeated reference', () => {
  const store = createStore(buildSeed())
  assert.equal(store.edition().voteUnitPrice, 200)
  const ada = store.getByCode('IWC27-0001')
  const tundeBefore = store.getByCode('IWC27-0002').voteUnits
  const buy = (units, ref) => store.purchaseVotes({
    contestantId: ada.id, units, buyerName: 'Fan', buyerEmail: 'fan@test.dev', ref,
  })
  buy(1, 'PAY-1')
  buy(2, 'PAY-2')
  buy(5, 'PAY-5')
  buy(4, 'PAY-CUSTOM')
  const again = buy(4, 'PAY-CUSTOM')
  assert.equal(again.duplicate, true)
  assert.equal(store.getByCode('IWC27-0001').voteUnits, ada.voteUnits + 1 + 2 + 5 + 4)
  assert.equal(store.getByCode('IWC27-0002').voteUnits, tundeBefore)
  store.signIn({ email: 'admin@iwc.demo', password: 'demo1234' })
  const paid = store.adminPayments().find((p) => p.ref === 'PAY-5')
  assert.equal(paid.amount, 5 * 200)
  assert.equal(paid.contestantId, ada.id)
})
