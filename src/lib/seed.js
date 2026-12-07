import { defaultSettings } from './settings.js'
import { countLines, countWords, excerpt } from './text.js'

const POEM_MARKET = `The troughs are full this morning,
plantain, pepper, the bright argument of oranges.
I walk in anyway, not as a sheep,
as a woman with a list and a little fear.

You said green pastures.
I have seen the grass between Mile 12 gutters
and it was trying.

Still, when the trader calls my name
the way my mother did,
I sit. I eat. I am not finished.

The valley is not a metaphor here.
It is the road after rain,
okada lights stuttering,
and a psalm I keep in my teeth
so nobody can take the tune.

Goodness does not follow me like a guard.
Some days I have to turn around
and go collect it from the woman
selling stockfish, who adds one extra
and says, go home.

And I do.
And the house is still a house.`

const POEM_KITE = `They named the bird and then the warning.
I was a boy when the proverb arrived
wearing somebody else's compound.

I have since watched a town argue with itself
until the argument became the town.
Nobody needed a stranger to begin it.
We had our own weather.

Still, the kite writes its slow circle
over my uncle's roof in Ibadan,
looking for the thing we loosen
when we are afraid of one another.

If the centre will not hold,
let it be because we opened our hands,
not because we were told
our hands were the wrong shape.

I send this up like a reply
tied to a string:
we are still here,
mending what the proverb predicted
and what it could not see.`

const POEM_LEDGER = `Home is not a door I can point to.
It is my father's handwriting
on the back of an old bill,
the sum wrong, the name certain.

You wrote that home is the mouth
that will not say your name kindly.
I believe you.
I also have a kitchen where the kettle
still knows my pace.

I keep two columns.
One for the country that learned my shadow.
One for the room that learned my hunger.

Neither column is clean.
I am not asking them to be.

If I must leave, I will carry the bill,
not as proof of light,
as proof somebody spelled me right
when the power failed.`

const POEM_CHORUS = `We were told to answer in our own voice
and I kept borrowing the choir.

This draft is the part I will not lend.
The proverb can keep its moral.
I am keeping the pause before it.`

const STORY_LETTER = `Amina,

You asked me to write as if the compound could still hear us. I am trying. The letter you sent in June is on the table, under a tin of milk I have not opened, and the fan is turning like a slow argument.

You said a woman once wrote to her friend because grief needed a witness who would not interrupt. I am not that woman, and you are not her friend in the novel, and Lagos is not Dakar. Still, I understand the need to put a life down in ink so it cannot be rearranged by somebody's new wife, or by a family meeting, or by the version of me that smiles on the phone and says I am fine.

Bello brought the second wife home on a Thursday. He used the word tradition the way some men use a key, as if the lock had been waiting and was grateful. His mother clapped. My mother did not come. I stood in our kitchen and counted the plates, because counting is a kind of prayer that does not ask you to forgive anyone.

I have not left the flat. You would tell me to leave. You left a whole marriage and made a shop of your own hands, and I admire you with a jealousy that is also love. I am not brave in your direction. I am brave in a smaller one. I have started a class on Tuesdays. I write my name on the register in the same hand I used at sixteen, before anyone told me a name could be borrowed by a household and returned only on feast days, slightly worn.

The children know more than I wanted them to know. Titi asked if the new woman would sleep in my room. I said no, which was true that night and may not stay true. I will not teach them to hate their father. I will teach them to read a letter all the way to the end, including the part where the writer refuses to disappear just to keep the peace of a house that has already chosen noise.

Last week I took the green notebook you gave me and I copied one sentence from the novel into the front, not to steal it, to remember the posture of a woman speaking to one person and, by that, to a whole courtyard. Then I shut the book and wrote my own pages. They are clumsier. They are mine. When Titi spilled zobo on the second page I did not scold her. The stain looks like a seal.

If you come in December, bring nothing for him. Bring the green-wrapper chocolates Titi likes, and your stubbornness. We will sit on the balcony above the generator hum. I will read you this, and you will tell me where I am still being polite. I am tired of being the polite archive of a decision I did not make. I would rather be the woman who finishes her letter and folds it once, clean, and sends it anyway.

Your sister in the long conversation,

Halima`

const STORY_DRUM = `The night before the festival, the drummer's apprentice, Sefi, was told to polish the talking drum and not to ask it anything. She polished it anyway, and she asked it anyway, because she had heard the proverb all her life: until the lion learns to speak, the hunt will always glorify the hunter. She was not a lion. She was a girl with a cloth over her shoulder and a list of songs the elders had already approved, each one safe enough to dance to.

In the square, the hunter's son was practising the story he would tell at dawn. In his version, his father had faced the animal alone, and the forest had gone quiet out of respect. Sefi had been in the bush that afternoon, fetching water, and she had seen six men, not one, and she had seen the animal already old and limping toward the shade. She had also seen her own uncle hold the rope and look away, as people do when they want the credit of courage without the memory of it.

She sat with the drum between her knees and tapped the edge the way she had been taught, not the centre, never the centre, until the rhythm was only a whisper. "If I play what I saw," she told the drum, "they will say a child has no memory." The drum, being wood and skin, said nothing. That was the trouble with proverbs. They sounded as if they had already done the brave thing for you, and they left the rest of us holding the rope, or the water, or the part of the truth that does not fit a chorus.

At dawn the square filled with wrappers and white shirts and the smell of fried plantain from the women who never miss a crowd. The hunter's son spoke beautifully. People nodded in the places where a story asks to be believed. When he finished, the lead drummer pointed to Sefi, who was only supposed to keep time under the chorus. Her fear and her anger arrived together and, for a moment, she could not tell them apart, so she stepped forward before either one could sit her back down.

She did not call his father a liar. She would not give the square that easy fight. She played the limp. She played six pairs of feet on dry leaves. She played the rope, and the look away, and the water still cold in the clay pot she had set down in order to see. The old women heard it first, the way they hear rain before the roof does. A murmur started at the back, where the market women stood with their arms folded, already tired of handsome versions.

The hunter's son laughed once, a small laugh meant to shrink her, then stopped, because his mother had turned her face toward the iroko and would not lend him her eyes. Sefi played until her wrists ached and the lead drummer's hand hovered, unsure whether to end the piece or to join it. She did not know if a drum counted as a lion. She knew the square could no longer pretend it had heard only one story.

When she lowered her hands, nobody clapped. Then one person did, a boy she did not know, and then the square remembered how. Afterwards the lead drummer said, "You have made the festival difficult." Sefi nodded, wrapping the drum in its cloth. "It was already difficult," she said. "It was only quiet." She carried it home through the heat, the hide still warm under her arm, the proverb walking behind her like something that had finally been answered, not by a speech, but by a girl who had been told to polish and not to speak.`

function person(p) {
  return {
    id: p.id,
    email: p.email,
    fullName: p.fullName,
    penName: p.penName || '',
    phone: p.phone || '',
    state: p.state || '',
    role: p.role,
    bio: p.bio || '',
    age: p.age ?? null,
    showFullName: false,
    createdAt: p.createdAt,
  }
}

function entryOf(e, author) {
  return {
    id: e.id,
    publicCode: e.code,
    authorId: author.id,
    title: e.title,
    category: e.category,
    body: e.body,
    excerpt: excerpt(e.body),
    inspiration: e.inspiration,
    wordCount: countWords(e.body),
    lineCount: countLines(e.body),
    status: e.status,
    voteCount: 0,
    authorPenName: author.penName,
    authorState: author.state,
    authorPublicName: null,
    createdAt: e.createdAt,
    updatedAt: e.updatedAt || e.createdAt,
    submittedAt: e.submittedAt || null,
  }
}

export function buildSeed() {
  const created = '2026-12-01T09:00:00.000Z'
  const writers = [
    person({ id: 'ada', email: 'ada@iwc.demo', fullName: 'Adaeze Okonkwo', penName: 'Adaeze', phone: '+234 803 000 0001', state: 'Lagos', role: 'contestant', age: 27, bio: 'Writes from the market end of the city.', createdAt: created }),
    person({ id: 'tunde', email: 'tunde@iwc.demo', fullName: 'Tunde Balogun', penName: 'T. Balogun', phone: '+234 805 000 0002', state: 'Oyo', role: 'contestant', age: 34, bio: 'A reply, not a retelling.', createdAt: created }),
    person({ id: 'fatima', email: 'fatima@iwc.demo', fullName: 'Fatima Bello', penName: 'F. Bello', phone: '+234 806 000 0003', state: 'Kano', role: 'contestant', age: 29, bio: 'Letters, courtyards, and what remains.', createdAt: created }),
    person({ id: 'chinedu', email: 'chinedu@iwc.demo', fullName: 'Chinedu Eze', penName: 'C. Eze', phone: '+234 807 000 0004', state: 'Anambra', role: 'contestant', age: 23, bio: 'Listening for the other version.', createdAt: created }),
    person({ id: 'zainab', email: 'zainab@iwc.demo', fullName: 'Zainab Yusuf', penName: 'Zainab Yusuf', phone: '+234 809 000 0005', state: 'Kwara', role: 'contestant', age: 26, bio: 'Two columns, neither of them clean.', createdAt: created }),
    person({ id: 'ngozi', email: 'ngozi@iwc.demo', fullName: 'Ngozi Ibe', penName: 'Ngozi Ibe', phone: '+234 810 000 0006', state: 'Enugu', role: 'contestant', age: 22, bio: 'Still in draft with the desk.', createdAt: created }),
    person({ id: 'ifeoma', email: 'newwriter@iwc.demo', fullName: 'Ifeoma Okoye', penName: 'Ifeoma', phone: '+234 811 000 0007', state: 'Rivers', role: 'contestant', age: 21, bio: '', createdAt: '2026-12-06T15:00:00.000Z' }),
    person({ id: 'kola', email: 'kola@iwc.demo', fullName: 'Kola Adeyemi', penName: 'K. Adeyemi', phone: '+234 812 000 0008', state: 'Ogun', role: 'contestant', age: 30, bio: '', createdAt: created }),
  ]
  const staff = [
    person({ id: 'judge', email: 'judge@iwc.demo', fullName: 'Ireti Lawson', role: 'judge', createdAt: created }),
    person({ id: 'admin', email: 'admin@iwc.demo', fullName: 'IWC Desk', role: 'admin', createdAt: created }),
    person({ id: 'reader', email: 'reader@iwc.demo', fullName: 'Seyi Adebanjo', role: 'voter', createdAt: '2026-12-02T08:00:00.000Z' }),
    person({ id: 'burst', email: 'burst@iwc.demo', fullName: 'Burst Reader', role: 'voter', createdAt: '2026-12-01T09:00:00.000Z' }),
    person({ id: 'ring1', email: 'ring1@iwc.demo', fullName: 'Ring One', role: 'voter', createdAt: '2026-12-07T11:00:00.000Z' }),
    person({ id: 'ring2', email: 'ring2@iwc.demo', fullName: 'Ring Two', role: 'voter', createdAt: '2026-12-07T11:00:30.000Z' }),
    person({ id: 'ring3', email: 'ring3@iwc.demo', fullName: 'Ring Three', role: 'voter', createdAt: '2026-12-07T11:01:00.000Z' }),
    person({ id: 'removed', email: 'removed@iwc.demo', fullName: 'Removed Reader', role: 'voter', createdAt: '2026-12-02T08:00:00.000Z' }),
  ]

  const catalogue = [
    { id: 'entry-ada', code: 'MKTP23', author: writers[0], title: 'Market Psalm', category: 'poem', body: POEM_MARKET, inspiration: 'Psalm 23', status: 'published', createdAt: '2026-12-03T10:00:00.000Z', submittedAt: '2026-12-03T10:00:00.000Z' },
    { id: 'entry-tunde', code: 'KITE23', author: writers[1], title: 'Reply to a Kite', category: 'poem', body: POEM_KITE, inspiration: 'Things Fall Apart by Chinua Achebe', status: 'published', createdAt: '2026-12-03T11:00:00.000Z', submittedAt: '2026-12-03T11:00:00.000Z' },
    { id: 'entry-fatima', code: 'LTR423', author: writers[2], title: 'The Second Address', category: 'story', body: STORY_LETTER, inspiration: 'So Long a Letter by Mariama Bâ', status: 'published', createdAt: '2026-12-04T09:00:00.000Z', submittedAt: '2026-12-04T09:00:00.000Z' },
    { id: 'entry-chinedu', code: 'DRUM23', author: writers[3], title: 'What the Drum Kept', category: 'story', body: STORY_DRUM, inspiration: 'The proverb about the hunter and the lion', status: 'published', createdAt: '2026-12-04T12:00:00.000Z', submittedAt: '2026-12-04T12:00:00.000Z' },
    { id: 'entry-zainab', code: 'LDGR23', author: writers[4], title: 'Ledger for a Name', category: 'poem', body: POEM_LEDGER, inspiration: 'Home by Warsan Shire', status: 'published', createdAt: '2026-12-05T09:30:00.000Z', submittedAt: '2026-12-05T09:30:00.000Z' },
    { id: 'entry-ngozi', code: 'CHRS23', author: writers[5], title: 'Unfinished Chorus', category: 'poem', body: POEM_CHORUS, inspiration: 'A choir proverb from my grandmother', status: 'submitted', createdAt: '2026-12-06T18:00:00.000Z', submittedAt: '2026-12-06T18:00:00.000Z' },
    { id: 'entry-kola', code: 'BRRW23', author: writers[7], title: 'Borrowed Lines', category: 'poem', body: 'This piece copied another writer and was withdrawn by the desk.', inspiration: 'Withdrawn', status: 'disqualified', createdAt: '2026-12-02T12:00:00.000Z', submittedAt: '2026-12-02T12:00:00.000Z' },
  ]

  const entries = catalogue.map((e) => entryOf(e, e.author))
  const votes = []
  const profiles = []
  const users = []

  function pushUser(p, { password = 'demo1234', emailConfirmed = true } = {}) {
    users.push({ id: p.id, email: p.email, password, emailConfirmed, createdAt: p.createdAt })
    profiles.push({
      ...p,
      guardianName: null,
      guardianConsent: false,
      consentAt: p.role === 'contestant' ? p.createdAt : null,
      banned: false,
      avatarUrl: '',
    })
  }
  for (const p of [...writers, ...staff]) pushUser(p)

  function addVote(partial) {
    votes.push({
      userAgent: 'demo',
      ipHash: null,
      ipBound: false,
      removedAt: null,
      removedBy: null,
      removalReason: null,
      ...partial,
    })
  }

  const targets = {
    'entry-ada': 126,
    'entry-tunde': 82,
    'entry-fatima': 73,
    'entry-chinedu': 40,
    'entry-zainab': 52,
  }
  let n = 0
  const start = Date.parse('2026-12-07T08:00:00.000Z')
  for (const [entryId, count] of Object.entries(targets)) {
    for (let i = 0; i < count; i++) {
      const id = `filler-${n}`
      const createdAt = '2026-12-02T10:00:00.000Z'
      const email = `reader${n}@votes.demo`
      pushUser({
        id,
        email,
        fullName: `Reader ${n + 1}`,
        penName: '',
        phone: '',
        state: '',
        role: 'voter',
        bio: '',
        age: null,
        showFullName: false,
        createdAt,
      })
      addVote({
        id: `vote-${id}`,
        entryId,
        voterId: id,
        createdAt: new Date(start + n * 60 * 1000).toISOString(),
        clientHint: `device-${id}`,
      })
      n += 1
    }
  }

  addVote({ id: 'vote-reader', entryId: 'entry-ada', voterId: 'reader', createdAt: '2026-12-07T10:15:00.000Z', clientHint: 'device-reader' })
  const burstAt = Date.parse('2026-12-07T15:00:00.000Z')
  ;['entry-ada', 'entry-tunde', 'entry-fatima', 'entry-chinedu', 'entry-zainab'].forEach((entryId, i) => {
    addVote({
      id: `vote-burst-${i}`,
      entryId,
      voterId: 'burst',
      createdAt: new Date(burstAt + i * 15 * 1000).toISOString(),
      clientHint: 'burst-laptop',
    })
  })
  ;['ring1', 'ring2', 'ring3'].forEach((voterId, i) => {
    addVote({
      id: `vote-${voterId}`,
      entryId: 'entry-tunde',
      voterId,
      createdAt: new Date(Date.parse('2026-12-07T11:04:00.000Z') + i * 20 * 1000).toISOString(),
      clientHint: 'demo-shared-phone',
    })
  })
  addVote({
    id: 'vote-removed',
    entryId: 'entry-ada',
    voterId: 'removed',
    createdAt: '2026-12-07T09:00:00.000Z',
    clientHint: 'device-removed',
    removedAt: '2026-12-07T09:30:00.000Z',
    removedBy: 'admin',
    removalReason: 'Reported as a second account of the same reader',
  })

  for (const e of entries) {
    e.voteCount = votes.filter((v) => v.entryId === e.id && !v.removedAt).length
  }

  const scores = [
    { id: 'score-ada', entryId: 'entry-ada', judgeId: 'judge', craft: 9, originality: 8, theme: 9, language: 8, comment: 'The psalm is answered from a real road, not decorated.', updatedAt: '2026-12-07T12:00:00.000Z' },
    { id: 'score-fatima', entryId: 'entry-fatima', judgeId: 'judge', craft: 8, originality: 9, theme: 8, language: 8, comment: 'A letter that knows the novel without borrowing its sentences.', updatedAt: '2026-12-07T12:20:00.000Z' },
  ]

  return {
    users,
    profiles,
    entries,
    votes,
    scores,
    settings: defaultSettings(),
  }
}

export const DEMO_PASSWORD = 'demo1234'
