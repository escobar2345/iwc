import assert from 'node:assert/strict'
import test from 'node:test'
import { buildSeed } from '../src/lib/seed.js'
import { createStore, emptyState } from '../src/lib/store.js'
import { flagsForVote, validateEntry } from '../src/lib/rules.js'
import { countWords } from '../src/lib/text.js'
import { supabaseConfigured } from '../src/lib/env.js'

const consent = {
  asContestant: true,
  fullName: 'Test Writer',
  penName: 'Tester',
  email: 'writer@test.dev',
  password: 'password1',
  phone: '+2348012345678',
  state: 'Lagos',
  age: 24,
  acceptRules: true,
  acceptOriginal: true,
  acceptPublic: true,
}

function poem(words = 30) {
  return Array.from({ length: words }, (_, i) => (i % 8 === 7 ? 'line\n' : 'word')).join(' ')
}

test('seed entries that are in review or public meet the limits', () => {
  const state = buildSeed()
  for (const e of state.entries.filter((x) => x.status === 'published' || x.status === 'submitted')) {
    const { errors } = validateEntry({ ...e, original: true })
    assert.deepEqual(errors, {}, `${e.title} ${JSON.stringify(errors)} words=${countWords(e.body)}`)
  }
  const ada = state.entries.find((e) => e.id === 'entry-ada')
  assert.equal(ada.voteCount, 128)
  const tunde = state.entries.find((e) => e.id === 'entry-tunde')
  assert.equal(tunde.voteCount, 86)
})

test('flags fresh accounts, shared devices, and bursts', () => {
  const state = buildSeed()
  const shared = state.votes.filter((v) => v.clientHint === 'demo-shared-phone' && !v.removedAt)
  assert.equal(shared.length, 3)
  for (const vote of shared) {
    const flags = flagsForVote(vote, state)
    assert.ok(flags.includes('Fresh account'), flags.join(','))
    assert.ok(flags.includes('Shared device'), flags.join(','))
  }
  const burst = state.votes.find((v) => v.id === 'vote-burst-0')
  const burstFlags = flagsForVote(burst, state)
  assert.ok(burstFlags.includes('Burst voting'))
  assert.equal(burstFlags.includes('Fresh account'), false)
  const calm = state.votes.find((v) => v.id === 'vote-filler-0')
  assert.deepEqual(flagsForVote(calm, state), [])
})

test('one vote per person per entry, no self-votes, rate limit, removal sticks', () => {
  let now = new Date('2026-12-07T12:00:00.000Z')
  const store = createStore(emptyState(), { now: () => new Date(now) })
  const author = store.signUp({ ...consent, email: 'author@test.dev', penName: 'Author' })
  store.saveEntry({ title: 'Mine', category: 'poem', body: poem(40), inspiration: 'A proverb', submit: true, original: true })
  const mine = store.dashboard().entry
  store._state.entries[0].status = 'published'
  store.setActor(null)

  assert.throws(() => store.vote(mine.id), /Sign in/)

  store.setActor(author.id)
  assert.throws(() => store.vote(mine.id), /own entry/)

  const reader = store.signUp({ fullName: 'Reader One', email: 'reader@test.dev', password: 'password1', asContestant: false })
  store.setActor(reader.id)
  const first = store.vote(mine.id, { clientHint: 'phone-a' })
  assert.equal(first.voteCount, 1)
  assert.throws(() => store.vote(mine.id), /already voted/)

  store._state.users.find((u) => u.id === reader.id).emailConfirmed = false
  const author2 = store.signUp({ ...consent, email: 'two@test.dev', penName: 'Two' })
  store.setActor(author2.id)
  store.saveEntry({ title: 'Second', category: 'poem', body: poem(40), inspiration: 'A proverb', submit: true, original: true })
  const second = store.dashboard().entry
  store._state.entries.find((e) => e.id === second.id).status = 'published'
  store.setActor(reader.id)
  assert.throws(() => store.vote(second.id), /Confirm your email/)
  store._state.users.find((u) => u.id === reader.id).emailConfirmed = true

  const ids = []
  for (let i = 0; i < 8; i++) {
    const w = store.signUp({ ...consent, email: `w${i}@test.dev`, penName: `W${i}` })
    store.setActor(w.id)
    store.saveEntry({ title: `T${i}`, category: 'poem', body: poem(40), inspiration: 'A proverb', submit: true, original: true })
    ids.push(store.dashboard().entry.id)
    store._state.entries.find((e) => e.id === ids[i]).status = 'published'
  }
  store.setActor(reader.id)
  let voted = 0
  for (const id of ids) {
    if (store.myVoteIds().includes(id)) continue
    try {
      store.vote(id, { clientHint: 'phone-a' })
      voted += 1
    } catch (err) {
      assert.equal(err.code, 'RATE')
      break
    }
  }
  assert.ok(voted < ids.length)
  assert.throws(() => store.vote(ids.at(-1)), /Too many votes/)

  now = new Date(now.getTime() + 11 * 60 * 1000)
  const left = ids.find((id) => !store.myVoteIds().includes(id))
  const after = store.vote(left, { clientHint: 'phone-a' })
  assert.equal(after.voteCount, 1)

  store._state.profiles.find((p) => p.id === 'nope')
  const admin = store.signUp({ fullName: 'Desk Admin', email: 'desk@test.dev', password: 'password1' })
  store._state.profiles.find((p) => p.id === admin.id).role = 'admin'
  const voteRow = store._state.votes.find((v) => v.entryId === mine.id && v.voterId === reader.id && !v.removedAt)
  store.setActor(admin.id)
  store.removeVote(voteRow.id, 'Same person, several accounts')
  assert.equal(store._state.entries.find((e) => e.id === mine.id).voteCount, 0)
  store.setActor(reader.id)
  assert.throws(() => store.vote(mine.id), /cannot be recast/)
})

test('unpublished work cannot take votes, and weights must sum to 100', () => {
  const store = createStore(emptyState(), { now: () => new Date('2026-12-07T12:00:00.000Z') })
  store.signUp({ ...consent })
  store.saveEntry({ title: 'Waiting', category: 'story', body: `${poem(320)} end`, inspiration: 'A novel', submit: true, original: true })
  const entry = store.dashboard().entry
  assert.equal(entry.status, 'submitted')
  const reader = store.signUp({ fullName: 'Reader', email: 'r2@test.dev', password: 'password1' })
  assert.throws(() => store.vote(entry.id), /not open for votes/)

  store._state.profiles.find((p) => p.id === reader.id).role = 'admin'
  store.setActor(reader.id)
  assert.throws(() => store.updateSettings({ voteWeight: 0.5, judgeWeight: 0.4 }), /100%/)
  const next = store.updateSettings({ votingOpen: false, voteWeight: 0.5, judgeWeight: 0.5 })
  assert.equal(next.votingOpen, false)
  store.setEntryStatus(entry.id, 'published')
  store.signOut()
  const voter = store.signUp({ fullName: 'Voter', email: 'v@test.dev', password: 'password1' })
  store.setActor(voter.id)
  assert.throws(() => store.vote(entry.id), /closed/)
})

test('ranking uses 40% votes and 60% judges when both exist', () => {
  const store = createStore(buildSeed())
  store.setActor('admin')
  const board = store.results({ preview: true })
  assert.equal(board.published, false)
  assert.ok(board.poetry.length >= 2)
  const ada = board.poetry.find((e) => e.publicCode === 'MKTP23')
  assert.ok(ada.combined > 0)
  assert.equal(ada.judgeCount, 1)
  const unscored = board.poetry.find((e) => e.judgeCount === 0)
  assert.equal(unscored.combined, null)
  store.signOut()
  const quiet = store.results()
  assert.deepEqual(quiet.poetry, [])
})

test('under-18 contestants need a guardian, and temp email is refused', () => {
  const store = createStore(emptyState())
  assert.throws(() => store.signUp({
    ...consent,
    age: 16,
    email: 'young@test.dev',
  }), /guardian/i)
  assert.throws(() => store.signUp({
    ...consent,
    email: 'me@mailinator.com',
  }), /permanent email/i)
})

test('supabase mode turns on only when both env values look real', () => {
  assert.equal(supabaseConfigured({}), false)
  assert.equal(supabaseConfigured({ VITE_SUPABASE_URL: 'https://YOUR_PROJECT.supabase.co', VITE_SUPABASE_ANON_KEY: 'YOUR_ANON_KEY' }), false)
  assert.equal(supabaseConfigured({ VITE_SUPABASE_URL: 'https://abc.supabase.co', VITE_SUPABASE_ANON_KEY: 'eyJreal' }), true)
})
