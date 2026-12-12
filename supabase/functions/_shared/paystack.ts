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

export async function creditVerified(reference: string, data: { metadata?: Record<string, string>; amount?: number; customer?: { email?: string } }) {
  const meta = data.metadata || {}
  const amountNaira = Math.round(Number(data.amount || 0) / 100)
  if (meta.kind === 'registration') return serviceRpc('iwc_confirm_registration', { p_ref: reference })
  return serviceRpc('credit_vote_payment', {
    p_ref: reference,
    p_contestant: meta.contestant_id,
    p_units: Number(meta.units || 0),
    p_amount: amountNaira,
    p_email: data.customer?.email || meta.email || '',
  })
}
