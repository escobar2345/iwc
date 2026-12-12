import { paystack } from '../_shared/paystack.ts'

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })
  try {
    const body = await req.json()
    const settings = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/editions?id=eq.iwc27&select=*`, {
      headers: { apikey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '', Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}` },
    }).then((r) => r.json())
    const row = settings[0]
    if (!row) throw new Error('Edition IWC27 is not in the database.')
    const kind = body.kind === 'registration' ? 'registration' : 'voting'
    const units = Math.max(1, Number(body.units || 1))
    const amount = kind === 'registration' ? Number(row.fee_naira) : units * Number(row.vote_unit_price)
    const reference = `IWC-${crypto.randomUUID()}`
    const email = String(body.email || '').trim()
    if (!email) throw new Error('An email is required for the receipt.')
    const origin = req.headers.get('origin') || Deno.env.get('SITE_URL') || ''
    const data = await paystack('/transaction/initialize', {
      method: 'POST',
      body: JSON.stringify({
        email,
        amount: amount * 100,
        reference,
        callback_url: `${origin}/pay/return`,
        metadata: { kind, contestant_id: body.contestantId || '', units: String(units), email },
      }),
    })
    return Response.json({ reference: data.reference || reference, authorization_url: data.authorization_url, access_code: data.access_code })
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : 'Could not start the payment.' }, { status: 400 })
  }
})
