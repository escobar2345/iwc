<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../lib/api.js'
import { DEMO_PASSWORD } from '../lib/seed.js'
import { refresh } from '../session.js'

const route = useRoute()
const router = useRouter()
const form = reactive({ email: '', password: '' })
const error = ref('')
const busy = ref(false)
const demo = api.mode === 'demo'

const samples = [
  ['Adaeze, writer', 'ada@iwc.demo'],
  ['Ifeoma, no entry yet', 'newwriter@iwc.demo'],
  ['Seyi, reader', 'reader@iwc.demo'],
  ['Ireti, judge', 'judge@iwc.demo'],
  ['Desk, admin', 'admin@iwc.demo'],
]

async function go(email, password) {
  error.value = ''
  busy.value = true
  try {
    await api.signIn({ email, password })
    await refresh()
    router.push(route.query.next || '/dashboard')
  } catch (err) {
    error.value = err.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="wrap narrow">
    <p class="kicker">Welcome back</p>
    <h1 class="page-title">Sign in</h1>
    <form @submit.prevent="go(form.email, form.password)">
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <label class="field">
        <span class="label">Email</span>
        <input v-model="form.email" type="email" autocomplete="username" required />
      </label>
      <label class="field">
        <span class="label">Password</span>
        <input v-model="form.password" type="password" autocomplete="current-password" required />
      </label>
      <button class="btn btn-primary btn-block" :disabled="busy" type="submit">{{ busy ? 'Please wait…' : 'Sign in' }}</button>
    </form>
    <p class="hint" style="margin-top: 1rem">New here? <router-link to="/register">Register</router-link>.</p>

    <section v-if="demo" class="card" style="padding: 1rem; margin-top: 1.4rem">
      <p class="kicker">Demo accounts</p>
      <p class="hint" style="margin: 0.35rem 0 0.7rem">Password for all of them: {{ DEMO_PASSWORD }}. These exist only in this browser.</p>
      <div class="row-actions">
        <button v-for="[label, email] in samples" :key="email" class="btn btn-ghost slim" type="button" @click="go(email, DEMO_PASSWORD)">{{ label }}</button>
      </div>
    </section>
  </div>
</template>
