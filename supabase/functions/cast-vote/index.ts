// Records a vote and stores a salted hash of the caller IP.
// The voter id always comes from the verified token, never from the request body.
// Deploy: supabase functions deploy cast-vote
// Secret:  supabase secrets set IP_HASH_SALT=a-long-random-string

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.86.0'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  })
}

async function sha256(value: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'POST only.' }, 405)

  try {
    const authHeader = req.headers.get('Authorization') || ''
    if (!authHeader.startsWith('Bearer ')) return json({ error: 'Sign in to vote.' }, 401)

    const url = Deno.env.get('SUPABASE_URL') ?? ''
    const anon = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    const userClient = createClient(url, anon, { global: { headers: { Authorization: authHeader } } })
    const { data: userData, error: userErr } = await userClient.auth.getUser()
    if (userErr || !userData.user) return json({ error: 'Sign in to vote.' }, 401)

    const body = await req.json().catch(() => ({}))
    const ip = (req.headers.get('x-forwarded-for') || req.headers.get('cf-connecting-ip') || 'unknown')
      .split(',')[0]
      .trim()
    const salt = Deno.env.get('IP_HASH_SALT') || 'set-IP_HASH_SALT'
    const ipHash = await sha256(`${salt}|${ip}`)

    const admin = createClient(url, service)
    const { data, error } = await admin.rpc('cast_vote_as', {
      p_voter_id: userData.user.id,
      p_entry_id: body.entry_id,
      p_client_hint: String(body.client_hint || '').slice(0, 64),
      p_user_agent: String(body.user_agent || '').slice(0, 300),
      p_ip_hash: ipHash,
    })
    if (error) return json({ error: error.message }, 400)
    return json(data)
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Vote failed.' }, 500)
  }
})
