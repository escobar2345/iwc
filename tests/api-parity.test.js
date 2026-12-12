import assert from 'node:assert/strict'
import test from 'node:test'
import { createDemoApi } from '../src/lib/demo.js'
import { createSupabaseApi } from '../src/lib/supabaseApi.js'

test('demo and supabase APIs expose the same methods', () => {
  globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} }
  globalThis.window = { addEventListener() {} }
  const demo = Object.keys(createDemoApi()).sort()
  const live = Object.keys(createSupabaseApi()).sort()
  assert.deepEqual(live, demo)
})
