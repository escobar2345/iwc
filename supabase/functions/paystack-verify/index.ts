import { corsPreflight, creditVerified, json, paystack } from '../_shared/paystack.ts'

Deno.serve(async (req) => {
  const preflight = corsPreflight(req)
  if (preflight) return preflight
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  try {
    const body = await req.json()
    const reference = String(body.reference || '')
    if (!reference) throw new Error('Missing payment reference.')
    const data = await paystack(`/transaction/verify/${encodeURIComponent(reference)}`)
    if (data.status !== 'success') return json({ ok: false, reference, status: data.status })
    const credited = await creditVerified(reference, data)
    return json({ ok: true, reference, duplicate: !!credited?.duplicate })
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Could not verify the payment.' }, 400)
  }
})
