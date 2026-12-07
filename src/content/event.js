import { LIMITS } from '../lib/limits.js'

export const event = {
  name: 'Inter-Textual Writing Competition',
  short: 'IWC',
  year: '2026',
  theme: 'Echoes',
  tagline: 'Write back to the words that made you.',
  dek: 'A December competition for poems and short stories that speak to another text — a proverb, a novel, a poem, a song, a scripture, a speech.',
  place: 'Nigeria',
  contactEmail: 'hello@intertextualwriting.example',
  dates: [
    { label: 'Registration and submissions', value: '1–20 December 2026' },
    { label: 'Public voting', value: '7–28 December 2026' },
    { label: 'Judging', value: '10–29 December 2026' },
    { label: 'Results', value: '30 December 2026' },
  ],
  limits: LIMITS,
  weights: { vote: 40, judge: 60 },
}

export const steps = [
  { n: '01', title: 'Register', text: 'Create a contestant account with your name, pen name, phone, and state. Entry is free.' },
  { n: '02', title: 'Submit one piece', text: 'A poem or a short story, written by you, in conversation with a text you name.' },
  { n: '03', title: 'Share your link', text: 'When the desk publishes your entry, send the vote link. WhatsApp is the fastest way.' },
  { n: '04', title: 'Readers and judges', text: 'Votes are 40% of the result. A judging panel is 60%. One campaign cannot decide the winner alone.' },
]

export const categories = [
  {
    id: 'poem',
    title: 'Poetry',
    text: `${LIMITS.poem.minWords}–${LIMITS.poem.maxWords} words, and no more than ${LIMITS.poem.maxLines} lines. Line breaks are part of the piece.`,
  },
  {
    id: 'story',
    title: 'Short story',
    text: `${LIMITS.story.minWords.toLocaleString('en-GB')}–${LIMITS.story.maxWords.toLocaleString('en-GB')} words. One entry only, in English.`,
  },
]

export const faqs = [
  {
    q: 'What does inter-textual mean here?',
    a: 'Your piece should be in conversation with another text. Name that text. Answer it, argue with it, or set it down in your own street. Do not copy it.',
  },
  {
    q: 'Who can enter?',
    a: 'Writers aged 16 and over, in Nigeria or anywhere else. If you are under 18, a parent or guardian has to consent. The competition is organised in Nigeria.',
  },
  {
    q: 'How does voting work?',
    a: 'A reader signs in with a confirmed email and may vote once for each entry. They can support more than one writer. They cannot vote for their own work. The count updates live.',
  },
  {
    q: 'Can someone cheat with many accounts?',
    a: 'One account can only vote once per entry, temporary inboxes are refused, and very fast voting is slowed down. The desk can see fresh accounts, shared phones, and bursts, and can remove those votes. Removed votes cannot be cast again.',
  },
  {
    q: 'Do votes alone pick the winner?',
    a: 'No. Public votes are 40% of the result in each category. Judges score craft, originality, the conversation with the source text, and language. That panel is 60%.',
  },
  {
    q: 'What do readers see?',
    a: 'Your pen name, state, and the writing, once the desk publishes it. Your email and phone stay private. You can also choose to show your full name.',
  },
]

export const rubric = [
  { key: 'craft', label: 'Craft', hint: 'Shape, scene, line, control' },
  { key: 'originality', label: 'Originality', hint: 'A mind at work, not a copy' },
  { key: 'theme', label: 'Conversation', hint: 'How it speaks to the text it names' },
  { key: 'language', label: 'Language', hint: 'Voice, rhythm, precision' },
]
