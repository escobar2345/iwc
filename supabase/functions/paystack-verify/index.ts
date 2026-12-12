import { creditVerified, paystack } from '../_shared/paystack.ts'

Deno.serve(async (req) => {
  try {
    const body = await req.json()
    const reference = String(body.reference || '')
    if (!reference) throw new Error('Missing payment reference.')
    const data = await paystack(`/transaction/verify/${encodeURIComponent(reference)}`)
    if (data.status !== 'success') return Response.json({ ok: false, reference, status: data.status })
    const credited = await creditVerified(reference, data)
    return Response.json({ ok: true, reference, duplicate: !!credited?.duplicate })
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : 'Could not verify the payment.' }, { status: 400 })
  }
})
