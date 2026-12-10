import { defaultEdition, defaultRubric } from '../content/edition.js'

const PW = 'demo1234'

function person(p) {
  return {
    id: p.id, email: p.email, role: p.role, fullName: p.fullName, phone: p.phone || '',
    institution: p.institution || '', department: p.department || '', level: p.level || '',
    state: p.state || '', bio: p.bio || '', createdAt: '2026-09-01T10:00:00.000Z',
  }
}

export function buildSeed() {
  const edition = { ...defaultEdition(), registrationOpen: true, votingOpen: true, resultsPublished: false }
  const users = []
  const profiles = []
  function add(p) {
    users.push({ id: p.id, email: p.email, password: PW, emailConfirmed: true, createdAt: p.createdAt })
    profiles.push(p)
  }
  add(person({ id: 'admin', email: 'admin@iwc.demo', role: 'admin', fullName: 'IWC Desk' }))
  add(person({ id: 'judge', email: 'judge@iwc.demo', role: 'judge', fullName: 'Ireti Lawson' }))
  add(person({ id: 'ada', email: 'ada@iwc.demo', role: 'contestant', fullName: 'Adaeze Okonkwo', phone: '+2348030000001', institution: 'University of Lagos', department: 'English', level: '300', state: 'Lagos', bio: 'Writes from the last desk by the window.' }))
  add(person({ id: 'tunde', email: 'tunde@iwc.demo', role: 'contestant', fullName: 'Tunde Balogun', phone: '+2348050000002', institution: 'University of Ibadan', department: 'Law', level: '400', state: 'Oyo', bio: 'Essays and arguments.' }))
  add(person({ id: 'fatima', email: 'fatima@iwc.demo', role: 'contestant', fullName: 'Fatima Bello', phone: '+2348060000003', institution: 'Bayero University', department: 'Mass Communication', level: '200', state: 'Kano', bio: 'Stories from the courtyard.' }))
  add(person({ id: 'zainab', email: 'zainab@iwc.demo', role: 'contestant', fullName: 'Zainab Yusuf', phone: '+2348090000005', institution: 'University of Ilorin', department: 'History', level: '300', state: 'Kwara', bio: 'True stories, carefully told.' }))

  const body = (n) => Array.from({ length: n }, (_, i) => `word${i % 12 === 0 ? '\n' : ''}`).join(' ')
  const contestants = [
    { id: 'c-ada', userId: 'ada', code: 'IWC27-0001', slug: 'iwc27-0001', category: 'poetry', title: 'Ink That Does Not Dry', body: body(80), status: 'published', public: true, paidAt: '2026-09-02T10:00:00.000Z', createdAt: '2026-09-02T09:00:00.000Z' },
    { id: 'c-tunde', userId: 'tunde', code: 'IWC27-0002', slug: 'iwc27-0002', category: 'essay', title: 'A Margin Wide Enough', body: body(120), status: 'published', public: true, paidAt: '2026-09-04T10:00:00.000Z', createdAt: '2026-09-04T09:00:00.000Z' },
    { id: 'c-fatima', userId: 'fatima', code: 'IWC27-0003', slug: 'iwc27-0003', category: 'fiction', title: 'The Second Address', body: body(140), status: 'published', public: true, paidAt: '2026-09-06T10:00:00.000Z', createdAt: '2026-09-06T09:00:00.000Z' },
    { id: 'c-zainab', userId: 'zainab', code: 'IWC27-0004', slug: 'iwc27-0004', category: 'nonfiction', title: 'What the Hall Kept', body: body(110), status: 'submitted', public: false, paidAt: '2026-09-12T10:00:00.000Z', createdAt: '2026-09-12T09:00:00.000Z' },
  ]
  const payments = contestants.map((c) => ({
    id: `pay-${c.id}`, ref: `REG-${c.code}`, userId: c.userId, contestantId: c.id,
    kind: 'registration', amount: 3000, units: 0, status: 'successful', provider: 'demo', createdAt: c.paidAt, paidAt: c.paidAt,
  }))
  const votes = []
  const plan = { 'c-ada': 48, 'c-tunde': 31, 'c-fatima': 22 }
  let i = 0
  for (const [contestantId, count] of Object.entries(plan)) {
    votes.push({
      id: `vote-${contestantId}`, contestantId, units: count, status: 'credited', removed: false,
      ref: `VOTE-SEED-${i}`, createdAt: '2026-12-01T12:00:00.000Z', buyerEmail: 'reader@votes.demo',
    })
    payments.push({
      id: `vpay-${i}`, ref: `VOTE-SEED-${i}`, contestantId, kind: 'voting', amount: count * 100, units: count,
      status: 'successful', provider: 'demo', createdAt: '2026-12-01T12:00:00.000Z',
    })
    i += 1
  }
  const scores = [{
    id: 'score-ada', contestantId: 'c-ada', judgeId: 'judge', voided: false, finalised: false,
    marks: { craft: 22, ideas: 20, language: 21, theme: 23 }, comment: 'Holds the theme without announcing it.', updatedAt: '2026-12-02T10:00:00.000Z',
  }]
  return {
    users, profiles, contestants, payments, votes, scores,
    certificates: [],
    news: [{
      id: 'news-1', slug: 'iwc27-opens', title: 'IWC27 opens under Ink and Infinity',
      body: 'Registration for students of Nigerian tertiary institutions runs from 3 August to 3 October 2026. The competition date is 12 February 2027. The fee is ₦3,000.',
      status: 'published', publishedAt: '2026-08-03T08:00:00.000Z',
    }],
    faqs: [
      { q: 'Who can enter?', a: 'Students of tertiary institutions in Nigeria.' },
      { q: 'What does it cost?', a: 'The registration fee is ₦3,000.' },
      { q: 'How are winners chosen?', a: 'Judges count for 60 percent. Paid public votes count for 40 percent. The desk confirms the vote formula before results are published.' },
    ],
    partners: [{ name: 'Opolo', note: 'Named on the hall banner at the previous edition, Rivers State University.' }],
    audit: [],
    rubric: defaultRubric(),
    edition,
    pages: {
      about: 'The Inter-Tertiary Writing Competition is for students of tertiary institutions in Nigeria. IWC27, themed Ink and Infinity, is held on 12 February 2027. Intertertiary Writers Hub will be linked when that platform is ready.',
    },
  }
}

export const DEMO_PASSWORD = PW
