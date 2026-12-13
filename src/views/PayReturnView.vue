<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../lib/api.js'
import { toast } from '../toast.js'

const route = useRoute()
const router = useRouter()
const message = ref('Checking the payment…')

onMounted(async () => {
  const reference = String(route.query.reference || route.query.trxref || '')
  try {
    const res = await api.verifyCheckout(reference)
    message.value = res.ok ? 'Payment confirmed.' : 'The payment is not confirmed yet.'
    toast(message.value)
  } catch (err) {
    message.value = err.message
  }
  window.setTimeout(() => router.push('/dashboard'), 900)
})
</script>

<template>
  <div class="wrap narrow"><p class="notice">{{ message }}</p></div>
</template>
