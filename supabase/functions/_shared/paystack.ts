export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

export function corsPreflight(req: Request) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders })
  return null
}

export function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: corsHeaders })
}

export function paystackSecret() {
  const secret = Deno.env.get('PAYSTACK_SECRET_KEY') || ''
  if (!secret) throw new Error('PAYSTACK_SECRET_KEY is not set.')
  return secret
}

export async function paystack(path: string, init: RequestInit = {}) {
  const res = await fetch(`https://api.paystack.co${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${paystackSecret()}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  })
  const body = await res.json()
  if (!res.ok || body.status === false) throw new Error(body.message || 'Paystack refused the request.')
  return body.data
}

export async function serviceRpc(name: string, args: Record<string, unknown>) {
  const url = Deno.env.get('SUPABASE_URL')
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const res = await fetch(`${url}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: key || '', Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  })
  const text = await res.text()
  if (!res.ok) throw new Error(text || `RPC ${name} failed.`)
  return text ? JSON.parse(text) : null
}

export async function callerId(req: Request) {
  const auth = req.headers.get('Authorization') || ''
  if (!auth.toLowerCase().startsWith('bearer ')) return null
  const res = await fetch(`${Deno.env.get('SUPABASE_URL')}/auth/v1/user`, {
    headers: { Authorization: auth, apikey: Deno.env.get('SUPABASE_ANON_KEY') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '' },
  })
  if (!res.ok) return null
  const user = await res.json()
  return user?.id || null
}

/** Compare two strings without returning early on the first different byte. */
export function timingSafeEqual(a: string, b: string) {
  const enc = new TextEncoder()
  const left = enc.encode(a)
  const right = enc.encode(b)
  const length = Math.max(left.length, right.length)
  let diff = left.length === right.length ? 0 : 1
  for (let i = 0; i < length; i++) diff |= (left[i] ?? 0) ^ (right[i] ?? 0)
  return diff === 0
}

export async function creditVerified(reference: string, data: { metadata?: Record<string, string>; amount?: number; customer?: { email?: string } }) {
  const meta = data.metadata || {}
  const amountKobo = Number(data.amount || 0)
  if (meta.kind === 'registration') {
    return serviceRpc('iwc_confirm_registration', { p_ref: reference, p_amount_kobo: amountKobo })
  }
  return serviceRpc('credit_vote_payment', {
    p_ref: reference,
    p_contestant: meta.contestant_id,
    p_units: Number(meta.units || 0),
    p_amount: Math.round(amountKobo / 100),
    p_email: data.customer?.email || meta.email || '',
  })
}
