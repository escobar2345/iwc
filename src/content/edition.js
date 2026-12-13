/** Defaults for IWC27. The live copy lives on the edition record so later years do not need a code change. */
export const CATEGORIES = [
  { id: 'poetry', name: 'Poetry', summary: 'Verse written by the contestant.' },
  { id: 'essay', name: 'Essay', summary: 'A reasoned essay on the edition theme.' },
  { id: 'fiction', name: 'Short Story Fiction', summary: 'An invented short story.' },
  { id: 'nonfiction', name: 'Short Story Non-fiction', summary: 'A true short story from lived experience.' },
]

export const LEVELS = ['100', '200', '300', '400', '500', 'Postgraduate']

/** Desk address. The SQL seed uses this same string. Change it, then set it in Admin → Settings after launch. */
export const CONTACT_EMAIL = 'hello@iwc.example'

/**
 * TODO: Placeholder until the owner chooses which registration fields a contestant types.
 * The server checks the same fields (see iwc_contestant_login). Change this list and that function together.
 * Default: contestant code (IWC27-xxxx) and the phone number on the registration.
 */
export const CONTESTANT_LOGIN_FIELDS = ['code', 'phone']

export const CONTESTANT_FIELD_LABELS = {
  code: 'Contestant code',
  phone: 'Phone number',
  email: 'Email',
  fullName: 'Full name',
}

export function defaultEdition() {
  return {
    id: 'iwc27',
    code: 'IWC27',
    product: 'Inter-Tertiary Writing Competition',
    short: 'IWC',
    theme: 'Ink and Infinity',
    competitionDate: '2027-02-12',
    eligibility: 'Students of tertiary institutions in Nigeria',
    feeNaira: 3000,
    registrationOpens: '2026-08-03',
    registrationCloses: '2026-10-03',
    registrationOpen: true,
    submissionsOpen: true,
    votingOpen: true,
    votingOpens: '2027-01-20',
    votingCloses: '2027-02-08',
    resultsPublished: false,
    judgeWeight: 0.6,
    voteWeight: 0.4,
    voteUnitPrice: 200,
    voteMethod: 'leader',
    showVoteCounts: true,
    contactEmail: CONTACT_EMAIL,
    itwhUrl: '',
    prizes: [
      { id: 'grand', label: 'Grand prize', amount: 300000 },
      { id: 'first', label: '1st position', amount: 150000 },
      { id: 'second', label: '2nd position', amount: 50000 },
      { id: 'best', label: 'Best Contestant of the Year', amount: null, note: 'Award and recognition' },
      { id: 'ambassador', label: 'Ambassador awards', amount: null, note: 'Award and recognition' },
    ],
  }
}

export function defaultRubric() {
  return [
    { key: 'craft', label: 'Craft', max: 25 },
    { key: 'ideas', label: 'Ideas', max: 25 },
    { key: 'language', label: 'Language', max: 25 },
    { key: 'theme', label: 'Engagement with the theme', max: 25 },
  ]
}

export function naira(n) {
  if (n == null) return ''
  return `₦${Number(n).toLocaleString('en-NG')}`
}
