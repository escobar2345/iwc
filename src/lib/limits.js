/** Entry limits. Keep the SQL in supabase/migrations in step with these numbers. */
export const LIMITS = {
  poem: { minWords: 20, maxWords: 600, maxLines: 60 },
  story: { minWords: 300, maxWords: 1500 },
  title: 120,
  inspiration: 160,
  bio: 280,
  bodyChars: 20000,
  comment: 800,
  minAge: 16,
  guardianAge: 18,
}

export const RATE = {
  maxVotesPer10Min: 8,
  freshAccountMs: 10 * 60 * 1000,
  burstWindowMs: 2 * 60 * 1000,
  burstCount: 4,
  sharedDeviceAccounts: 3,
}

export const DISPOSABLE_DOMAINS = [
  'mailinator.com',
  'guerrillamail.com',
  'guerrillamail.info',
  'tempmail.com',
  'yopmail.com',
  '10minutemail.com',
  'trashmail.com',
  'getnada.com',
  'sharklasers.com',
  'dispostable.com',
  'maildrop.cc',
  'fakeinbox.com',
]
