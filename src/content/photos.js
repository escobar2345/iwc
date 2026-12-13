/** Photographs from the previous IWC, held at Rivers State University. */
export const photos = {
  hallListener: {
    src: '/photos/iwc-01.webp',
    alt: 'A writer seated in the hall at the last IWC, looking toward the front.',
    caption: 'In the hall',
  },
  hall: {
    src: '/photos/iwc-02.webp',
    alt: 'Writers seated in rows at the last IWC, Rivers State University.',
    caption: 'The hall',
  },
  audience: {
    src: '/photos/iwc-03.webp',
    alt: 'A writer in the audience at the last IWC.',
    caption: 'Listening',
  },
  host: {
    src: '/photos/iwc-04.webp',
    alt: 'The host speaking in front of the IWC banner at Rivers State University.',
    caption: 'The host, in front of the banner',
  },
  attentive: {
    src: '/photos/iwc-05.webp',
    alt: 'A writer listening, hands folded, at the last IWC.',
    caption: 'Waiting on the next line',
  },
  lanyard: {
    src: '/photos/iwc-06.webp',
    alt: 'A writer with a lanyard, seated in the hall.',
    caption: 'A writer in the hall',
  },
  frontRow: {
    src: '/photos/iwc-07.webp',
    alt: 'A young man in the front of the hall at the last IWC.',
    caption: 'Front of the hall',
  },
  panel: {
    src: '/photos/iwc-08.webp',
    alt: 'The panel seated at a long table during the last IWC.',
    caption: 'The panel table',
  },
  quiet: {
    src: '/photos/iwc-09.webp',
    alt: 'A writer watching the front of the hall.',
    caption: 'Still listening',
  },
  reader: {
    src: '/photos/iwc-10.webp',
    alt: 'A reader in the audience at the last IWC.',
    caption: 'In the audience',
  },
  leaning: {
    src: '/photos/iwc-11.webp',
    alt: 'A writer leaning forward in the hall.',
    caption: 'Leaning in',
  },
  mic: {
    src: '/photos/iwc-12.webp',
    alt: 'A writer speaking into a microphone at the last IWC.',
    caption: 'At the microphone',
  },
}

export const gallery = [
  photos.host,
  photos.mic,
  photos.panel,
  photos.hall,
  photos.attentive,
  photos.hallListener,
  photos.audience,
  photos.lanyard,
  photos.frontRow,
  photos.leaning,
  photos.reader,
  photos.quiet,
]

/**
 * The twelve named screens each get a different photograph.
 * Further pages reuse a shot, with a different crop so the hall does not repeat as the same frame.
 */
const routePhoto = {
  home: photos.host, // iwc-04
  about: photos.audience, // iwc-03
  rules: photos.hall, // iwc-02
  register: photos.mic, // iwc-12
  submit: photos.leaning, // iwc-11
  contestant: photos.attentive, // iwc-05 entry and vote
  results: photos.frontRow, // iwc-07
  consent: photos.quiet, // iwc-09
  login: photos.hallListener, // iwc-01
  'contestant-login': { ...photos.hallListener, position: 'center 40%' },
  vote: { ...photos.mic, position: 'center 28%' },
  dashboard: photos.lanyard, // iwc-06
  judge: photos.panel, // iwc-08
  admin: photos.reader, // iwc-10
  contestants: { ...photos.lanyard, position: 'center 82%' },
  edition: { ...photos.lanyard, position: 'center 15%' },
  categories: { ...photos.leaning, position: 'center 70%' },
  how: { ...photos.hall, position: 'center 78%' },
  faq: { ...photos.quiet, position: 'center 35%' },
  news: { ...photos.audience, position: 'center 20%' },
  sponsors: { ...photos.host, position: 'center 55%' },
  gallery: { ...photos.panel, position: 'center 25%' },
  judges: { ...photos.panel, position: 'center 60%' },
  contact: { ...photos.hallListener, position: 'center 40%' },
  terms: { ...photos.hall, position: 'center 18%' },
  privacy: { ...photos.reader, position: 'center 30%' },
  verify: { ...photos.frontRow, position: 'center 12%' },
  missing: { ...photos.attentive, position: 'center 45%' },
}

export function photoFor(name) {
  return routePhoto[name] || photos.hallListener
}
