export function supabaseConfigured(env = import.meta.env || {}) {
  const url = String(env.VITE_SUPABASE_URL || '').trim()
  const key = String(env.VITE_SUPABASE_ANON_KEY || '').trim()
  const missing = (v) => !v || /YOUR_|your-project|changeme|placeholder/i.test(v)
  return !missing(url) && !missing(key)
}

export function voteViaEdge(env = import.meta.env || {}) {
  return String(env.VITE_VOTE_VIA_EDGE || 'true') !== 'false'
}
