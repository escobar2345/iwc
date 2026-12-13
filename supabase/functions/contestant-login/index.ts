import { corsPreflight, json, serviceRpc } from '../_shared/paystack.ts'

Deno.serve(async (req) => {
  const preflight = corsPreflight(req)
  if (preflight) return preflight
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  try {
    const body = await req.json()
    const matched = await serviceRpc('iwc_contestant_login', {
      p_code: String(body.code || ''),
      p_phone: String(body.phone || ''),
    })
    const email = matched?.email
    if (!email) throw new Error('Those details do not match a paid registration.')
    const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
    const url = Deno.env.get('SUPABASE_URL')
    const linkRes = await fetch(`${url}/auth/v1/admin/generate_link`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${service}`, apikey: service, 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'magiclink', email }),
    })
    const link = await linkRes.json()
    const token = link?.hashed_token || link?.properties?.hashed_token
    if (!linkRes.ok || !token) throw new Error('Could not open the contestant session.')
    const verifyRes = await fetch(`${url}/auth/v1/verify`, {
      method: 'POST',
      headers: { apikey: service, 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'magiclink', token_hash: token }),
    })
    const session = await verifyRes.json()
    if (!verifyRes.ok || !session.access_token) throw new Error('Could not open the contestant session.')
    return json({ access_token: session.access_token, refresh_token: session.refresh_token })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Those details do not match a paid registration.'
    const safe = /too many tries/i.test(message) ? message : 'Those details do not match a paid registration.'
    return json({ error: safe }, 401)
  }
})
