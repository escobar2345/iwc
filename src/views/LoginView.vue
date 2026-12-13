<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageBanner from '../components/PageBanner.vue'
import { photos } from '../content/photos.js'
import { api } from '../lib/api.js'
import { DEMO_PASSWORD } from '../lib/seed.js'
import { refresh, session } from '../session.js'

const route = useRoute()
const router = useRouter()
const form = reactive({ email: '', password: '' })
const error = ref('')
const busy = ref(false)
const demo = api.mode === 'demo'

const samples = [
  ['Open the admin desk', 'admin@iwc.demo'],
  ['Open the judge page', 'judge@iwc.demo'],
  ['Adaeze, writer', 'ada@iwc.demo'],
  ['Ifeoma, no entry yet', 'newwriter@iwc.demo'],
  ['Seyi, reader', 'reader@iwc.demo'],
]

function afterSignIn(ignoreNext) {
  const next = typeof route.query.next === 'string' ? route.query.next : ''
  if (!ignoreNext && next.startsWith('/') && !next.startsWith('//')) {
    router.push(next)
    return
  }
  const role = session.user?.role
  if (role === 'admin') router.push('/admin')
  else if (role === 'judge') router.push('/judge')
  else if (role === 'contestant') router.push('/dashboard')
  else router.push('/entries')
}

async function go(email, password, ignoreNext = false) {
  error.value = ''
  busy.value = true
  try {
    await api.signIn({ email, password })
    await refresh()
    afterSignIn(ignoreNext)
  } catch (err) {
    error.value = err.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <PageBanner
    :src="photos.hallListener.src"
    :alt="photos.hallListener.alt"
    kicker="IWC"
    title="Sign in"
    lede="Writers, readers, judges, and the desk use the same door."
  />
  <div class="wrap narrow">
    <section v-if="demo" class="card" style="padding: 1rem; margin-bottom: 1.2rem">
      <p class="kicker">Demo accounts</p>
      <p class="hint" style="margin: 0.35rem 0 0.8rem">Shown only in this preview. Password for every one: {{ DEMO_PASSWORD }}. Nothing here is the live competition.</p>
      <div class="row-actions">
        <button
          v-for="[label, email] in samples"
          :key="email"
          class="btn slim"
          :class="email.startsWith('admin') || email.startsWith('judge') ? 'btn-primary' : 'btn-ghost'"
          type="button"
          @click="go(email, DEMO_PASSWORD, true)"
        >{{ label }}</button>
      </div>
    </section>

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
    <p v-if="route.query.as === 'admin'" class="notice">The admin desk needs a staff sign-in. Contestant details do not open it.</p>
    <p v-else-if="route.query.as === 'judge'" class="notice">The judge desk needs a staff sign-in.</p>
    <p class="hint" style="margin-top: 1rem">New here? <router-link to="/register">Register</router-link>. <router-link to="/forgot">Forgot password</router-link>.</p>
    <p class="hint">Already registered? <router-link to="/login/contestant">Contestant sign in</router-link> uses your contestant code and phone, not this password.</p>
    <figure class="edition-close">
      <img :src="photos.lanyard.src" :alt="photos.lanyard.alt" loading="lazy" />
      <figcaption>Last edition · {{ photos.lanyard.caption }}</figcaption>
    </figure>
  </div>
</template>
