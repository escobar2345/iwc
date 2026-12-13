import { CATEGORIES, CONTACT_EMAIL } from './edition.js'

export const event = {
  name: 'Inter-Tertiary Writing Competition',
  short: 'IWC',
  year: '2027',
  code: 'IWC27',
  theme: 'Ink and Infinity',
  tagline: 'Ink and Infinity',
  place: 'Nigeria',
  contactEmail: CONTACT_EMAIL,
  competitionDate: '12 February 2027',
  fee: '₦3,000',
  dates: [
    { label: 'Registration', value: '3 August – 3 October 2026' },
    { label: 'Competition date', value: '12 February 2027' },
  ],
  weights: { vote: 40, judge: 60 },
}

export const steps = [
  { n: '01', title: 'Register', text: 'Students of Nigerian tertiary institutions register and pay ₦3,000.' },
  { n: '02', title: 'Get verified', text: 'A successful payment creates your contestant record. The desk reviews it.' },
  { n: '03', title: 'Campaign', text: 'Approved contestants share a voting link. Votes are paid and checked on the server.' },
  { n: '04', title: 'Result', text: 'Judges are 60%. Paid votes are 40%. The desk publishes the table.' },
]

export const categories = CATEGORIES.map((c) => ({ id: c.id, title: c.name, text: c.summary }))
