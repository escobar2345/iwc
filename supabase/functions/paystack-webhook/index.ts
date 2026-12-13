import { creditVerified, paystackSecret, timingSafeEqual } from '../_shared/paystack.ts'

function hex(buffer: ArrayBuffer) {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

Deno.serve(async (req) => {
  const raw = new Uint8Array(await req.arrayBuffer())
  const signature = req.headers.get('x-paystack-signature') || ''
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(paystackSecret()), { name: 'HMAC', hash: 'SHA-512' }, false, ['sign'])
  const digest = hex(await crypto.subtle.sign('HMAC', key, raw))
  if (!timingSafeEqual(digest, signature)) return new Response('Invalid signature', { status: 401 })
  const event = JSON.parse(new TextDecoder().decode(raw))
  if (event.event === 'charge.success' && event.data?.status === 'success') {
    await creditVerified(event.data.reference, event.data)
  }
  return Response.json({ received: true })
})
