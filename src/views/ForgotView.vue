<script setup>
import { ref } from 'vue'
import PageBanner from '../components/PageBanner.vue'
import { photos } from '../content/photos.js'
import { api } from '../lib/api.js'

const email = ref('')
const busy = ref(false)
const error = ref('')
const result = ref(null)

async function send() {
  error.value = ''
  busy.value = true
  try {
    result.value = await api.requestPasswordReset(email.value)
  } catch (err) {
    error.value = err.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <PageBanner :src="photos.hallListener.src" :alt="photos.hallListener.alt" kicker="Account" title="Reset your password" lede="We send the link to the email on the account." />
  <div class="wrap narrow">
    <form v-if="!result" @submit.prevent="send">
      <p v-if="error" class="error">{{ error }}</p>
      <label class="field"><span class="label">Email</span><input v-model="email" type="email" required /></label>
      <button class="btn btn-primary btn-block" :disabled="busy">{{ busy ? 'Sending…' : 'Send reset link' }}</button>
    </form>
    <section v-else class="card">
      <p class="kicker">Check your email</p>
      <h2>If that account exists, a reset link is on its way.</h2>
      <p v-if="api.mode === 'demo'" class="hint">This preview cannot send email. Use password demo1234, or open the reset page with the preview token below.</p>
      <p v-if="result.demoToken" class="share-scroll">{{ result.demoToken }}</p>
      <div class="cta-row">
        <router-link v-if="result.demoToken" class="btn btn-primary" :to="`/reset?token=${result.demoToken}`">Continue in this preview</router-link>
        <router-link class="btn btn-ghost" to="/login">Back to sign in</router-link>
      </div>
    </section>
  </div>
</template>
