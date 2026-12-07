export function mapEntry(row) {
  if (!row) return null
  return {
    id: row.id,
    publicCode: row.public_code,
    authorId: row.author_id,
    title: row.title || '',
    category: row.category,
    body: row.body || '',
    excerpt: row.excerpt || '',
    inspiration: row.inspiration || '',
    wordCount: row.word_count || 0,
    lineCount: row.line_count || 0,
    status: row.status,
    voteCount: row.vote_count || 0,
    authorPenName: row.author_pen_name || '',
    authorState: row.author_state || '',
    authorPublicName: row.author_public_name || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    submittedAt: row.submitted_at,
  }
}

export function mapProfile(row, user) {
  if (!row) return null
  return {
    id: row.id,
    email: row.email || user?.email || '',
    fullName: row.full_name || '',
    penName: row.pen_name || '',
    phone: row.phone || '',
    state: row.state || '',
    role: row.role,
    bio: row.bio || '',
    age: row.age,
    showFullName: !!row.show_full_name,
    guardianName: row.guardian_name,
    guardianConsent: !!row.guardian_consent,
    consentAt: row.consent_at,
    banned: !!row.banned,
    avatarUrl: row.avatar_url || '',
    createdAt: row.created_at,
    emailConfirmed: !!(user?.email_confirmed_at || user?.confirmed_at),
  }
}

export function mapSettings(row) {
  return {
    registrationOpen: !!row.registration_open,
    submissionsOpen: !!row.submissions_open,
    votingOpen: !!row.voting_open,
    resultsPublished: !!row.results_published,
    autoPublish: !!row.auto_publish,
    voteWeight: Number(row.vote_weight),
    judgeWeight: Number(row.judge_weight),
    maxVotesPer10Min: Number(row.max_votes_per_10_min),
    requireConfirmedEmail: !!row.require_confirmed_email,
  }
}

export function mapScore(row) {
  if (!row) return null
  return {
    id: row.id,
    entryId: row.entry_id,
    judgeId: row.judge_id,
    craft: row.craft,
    originality: row.originality,
    theme: row.theme,
    language: row.language,
    comment: row.comment || '',
    updatedAt: row.updated_at,
  }
}

export function mapVote(row) {
  return {
    id: row.id,
    entryId: row.entry_id,
    voterId: row.voter_id,
    createdAt: row.created_at,
    userAgent: row.user_agent || '',
    clientHint: row.client_hint || '',
    ipHash: row.ip_hash,
    ipBound: !!row.ip_bound,
    removedAt: row.removed_at,
    removedBy: row.removed_by,
    removalReason: row.removal_reason,
  }
}

const ENTRY_LIST = 'id, public_code, title, category, excerpt, inspiration, word_count, line_count, status, vote_count, author_id, author_pen_name, author_state, author_public_name, created_at, updated_at, submitted_at'
export const ENTRY_LIST_COLUMNS = ENTRY_LIST
