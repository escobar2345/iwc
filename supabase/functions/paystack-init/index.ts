import { callerId, corsPreflight, json, paystack, serviceRpc } from '../_shared/paystack.ts'

Deno.serve(async (req) => {
  const preflight = corsPreflight(req)
  if (preflight) return preflight
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  try {
    const body = await req.json()
    const kind = body.kind === 'registration' ? 'registration' : 'voting'
    const units = Math.max(1, Number(body.units || 1))
    const email = String(body.email || '').trim()
    if (!email) throw new Error('An email is required for the receipt.')
    const userId = await callerId(req)
    const reference = `IWC-${crypto.randomUUID()}`
    const prepared = await serviceRpc('iwc_prepare_checkout', {
      p_user: userId,
      p_kind: kind,
      p_ref: reference,
      p_contestant: body.contestantId || null,
      p_units: units,
      p_email: email,
    })
    const origin = req.headers.get('origin') || Deno.env.get('SITE_URL') || ''
    const data = await paystack('/transaction/initialize', {
      method: 'POST',
      body: JSON.stringify({
        email,
        amount: prepared.amount_kobo,
        reference: prepared.reference,
        callback_url: `${origin}/pay/return`,
        metadata: {
          kind: prepared.kind,
          contestant_id: prepared.contestant_id,
          units: String(prepared.units),
          email,
        },
      }),
    })
    return json({ reference: data.reference || prepared.reference, authorization_url: data.authorization_url, access_code: data.access_code })
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Could not start the payment.' }, 400)
  }
})
