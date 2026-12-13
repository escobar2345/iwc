/** Rules the Paystack webhook and iwc_prepare_checkout both follow. */

export function bindRegistrationPayment(payments, { userId, reference }) {
  const pending = payments.find((p) => p.userId === userId && p.kind === 'registration' && p.status === 'pending')
  if (!pending) throw new Error('No registration payment is waiting.')
  pending.ref = reference
  return pending
}

export function confirmRegistrationPayment(payments, { reference, amountKobo, feeNaira }) {
  const pay = payments.find((p) => p.ref === reference && p.kind === 'registration')
  if (!pay) throw new Error('Payment not found.')
  if (amountKobo !== Number(feeNaira) * 100) throw new Error('Amount does not match the registration fee.')
  if (pay.status === 'successful') return { duplicate: true, ref: reference }
  pay.status = 'successful'
  return { duplicate: false, ref: reference }
}

export function confirmVoteAmount({ units, amountKobo, voteUnitPrice }) {
  if (amountKobo !== Number(units) * Number(voteUnitPrice) * 100) {
    throw new Error('Amount does not match the vote price.')
  }
}
