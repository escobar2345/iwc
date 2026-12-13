import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { bindRegistrationPayment, confirmRegistrationPayment, confirmVoteAmount } from '../src/lib/checkout.js'

test('a Paystack reference replaces the pending REG- row before it can be confirmed', () => {
  const payments = [{
    ref: 'REG-IWC27-0001', userId: 'writer', kind: 'registration', status: 'pending', contestantId: 'c1', amount: 3000,
  }]
  const bound = bindRegistrationPayment(payments, { userId: 'writer', reference: 'IWC-abc' })
  assert.equal(bound.ref, 'IWC-abc')
  assert.throws(
    () => confirmRegistrationPayment(payments, { reference: 'IWC-other', amountKobo: 300000, feeNaira: 3000 }),
    /Payment not found/,
  )
  const ok = confirmRegistrationPayment(payments, { reference: 'IWC-abc', amountKobo: 300000, feeNaira: 3000 })
  assert.equal(ok.duplicate, false)
  const again = confirmRegistrationPayment(payments, { reference: 'IWC-abc', amountKobo: 300000, feeNaira: 3000 })
  assert.equal(again.duplicate, true)
})

test('the paid kobo amount must match the fee or the vote price', () => {
  const payments = [{ ref: 'IWC-abc', kind: 'registration', status: 'pending', amount: 3000 }]
  assert.throws(
    () => confirmRegistrationPayment(payments, { reference: 'IWC-abc', amountKobo: 100, feeNaira: 3000 }),
    /Amount does not match the registration fee/,
  )
  assert.throws(
    () => confirmVoteAmount({ units: 3, amountKobo: 100, voteUnitPrice: 100 }),
    /Amount does not match the vote price/,
  )
  assert.doesNotThrow(() => confirmVoteAmount({ units: 3, amountKobo: 30000, voteUnitPrice: 100 }))
})

test('the migration binds the checkout reference and checks the amount', () => {
  const sql = readFileSync(new URL('../supabase/migrations/20261212180000_iwc27_complete.sql', import.meta.url), 'utf8')
  assert.match(sql, /iwc_prepare_checkout/)
  assert.match(sql, /No registration payment is waiting/)
  assert.match(sql, /Amount does not match the registration fee/)
  assert.match(sql, /Amount does not match the vote price/)
  const retired = readFileSync(new URL('../supabase/migrations/20261210120000_iwc27_platform.sql', import.meta.url), 'utf8')
  assert.doesNotMatch(retired, /create table/i)
})
