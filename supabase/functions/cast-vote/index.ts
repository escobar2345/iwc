Deno.serve(() => new Response(JSON.stringify({ error: 'This function is retired. Votes are credited by paystack-webhook.' }), {
  status: 410,
  headers: { 'Content-Type': 'application/json' },
}))
