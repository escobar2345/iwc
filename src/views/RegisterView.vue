<script setup>
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageBanner from '../components/PageBanner.vue'
import { photos } from '../content/photos.js'
import { STATES } from '../content/states.js'
import { api } from '../lib/api.js'
import { refresh, session } from '../session.js'

const route = useRoute()
const router = useRouter()
const mode = ref(route.query.as === 'reader' ? 'reader' : 'contestant')
const pending = ref(false)
const busy = ref(false)
const formError = ref('')
const fieldErrors = ref({})
const form = reactive({
  fullName: '',
  penName: '',
  email: '',
  password: '',
  confirm: '',
  phone: '',
  state: '',
  age: '',
  bio: '',
  showFullName: false,
  guardianName: '',
  guardianConsent: false,
  acceptRules: false,
  acceptOriginal: false,
  acceptPublic: false,
})

const needsGuardian = computed(() => mode.value === 'contestant' && Number(form.age) > 0 && Number(form.age) < 18)
const alreadyContestant = computed(() => ['contestant', 'admin'].includes(session.user?.role))

function payload() {
  return {
    ...form,
    age: form.age === '' ? '' : Number(form.age),
    asContestant: mode.value === 'contestant',
  }
}

async function submit() {
  formError.value = ''
  fieldErrors.value = {}
  if (form.password !== form.confirm && !(session.user && mode.value === 'contestant')) {
    fieldErrors.value = { confirm: 'Those passwords do not match.' }
    return
  }
  busy.value = true
  try {
    if (session.user && mode.value === 'contestant' && session.user.role === 'voter') {
      await api.becomeContestant(payload())
      await refresh()
      router.push(route.query.next || '/submit')
      return
    }
    const res = await api.signUp(payload())
    if (res.needsConfirmation) {
      pending.value = true
      return
    }
    await refresh()
    router.push(route.query.next || (mode.value === 'contestant' ? '/submit' : '/entries'))
  } catch (err) {
    fieldErrors.value = err.fields || {}
    formError.value = err.fields ? '' : err.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <PageBanner :src="photos.mic.src" :alt="photos.mic.alt" kicker="Join IWC 2026" title="Register" lede="One poem or one short story. Readers only need an account so a vote counts once." />
  <div class="wrap narrow">

    <div v-if="pending" class="notice good" role="status">
      Check your email and confirm the address, then sign in. Your contestant details are saved with the account.
    </div>

    <template v-else>
      <div v-if="!session.settings.registrationOpen && mode === 'contestant'" class="notice">
        Registration for writers is closed. You can still create a reader account and vote while voting is open.
      </div>
      <div v-if="alreadyContestant" class="notice good">
        You’re already registered as a writer.
        <router-link to="/dashboard"> Go to your dashboard.</router-link>
      </div>

      <div class="seg" role="tablist">
        <button type="button" :class="{ on: mode === 'contestant' }" @click="mode = 'contestant'">I’m entering</button>
        <button type="button" :class="{ on: mode === 'reader' }" @click="mode = 'reader'">I’m here to vote</button>
      </div>

      <form @submit.prevent="submit">
        <p v-if="formError || fieldErrors.form" class="error" role="alert">{{ formError || fieldErrors.form }}</p>
        <label class="field">
          <span class="label">{{ mode === 'contestant' ? 'Full name' : 'Your name' }}</span>
          <input v-model="form.fullName" autocomplete="name" required />
          <span v-if="fieldErrors.fullName" class="error">{{ fieldErrors.fullName }}</span>
        </label>
        <label v-if="mode === 'contestant'" class="field">
          <span class="label">Pen name</span>
          <span class="hint">This is what readers see, unless you choose to show your full name too.</span>
          <input v-model="form.penName" required />
          <span v-if="fieldErrors.penName" class="error">{{ fieldErrors.penName }}</span>
        </label>
        <label class="field" v-if="!(session.user && mode === 'contestant')">
          <span class="label">Email</span>
          <input v-model="form.email" type="email" autocomplete="email" required />
          <span v-if="fieldErrors.email" class="error">{{ fieldErrors.email }}</span>
        </label>
        <label class="field" v-if="!(session.user && mode === 'contestant')">
          <span class="label">Password</span>
          <input v-model="form.password" type="password" autocomplete="new-password" required minlength="8" />
          <span v-if="fieldErrors.password" class="error">{{ fieldErrors.password }}</span>
        </label>
        <label class="field" v-if="!(session.user && mode === 'contestant')">
          <span class="label">Confirm password</span>
          <input v-model="form.confirm" type="password" autocomplete="new-password" required />
          <span v-if="fieldErrors.confirm" class="error">{{ fieldErrors.confirm }}</span>
        </label>

        <template v-if="mode === 'contestant'">
          <label class="field">
            <span class="label">Phone</span>
            <input v-model="form.phone" type="tel" inputmode="tel" placeholder="+234 …" autocomplete="tel" required />
            <span v-if="fieldErrors.phone" class="error">{{ fieldErrors.phone }}</span>
          </label>
          <label class="field">
            <span class="label">State</span>
            <select v-model="form.state" required>
              <option value="" disabled>Choose</option>
              <option v-for="s in STATES" :key="s" :value="s">{{ s }}</option>
            </select>
            <span v-if="fieldErrors.state" class="error">{{ fieldErrors.state }}</span>
          </label>
          <label class="field">
            <span class="label">Age</span>
            <input v-model="form.age" type="number" min="16" max="100" inputmode="numeric" required />
            <span v-if="fieldErrors.age" class="error">{{ fieldErrors.age }}</span>
          </label>
          <template v-if="needsGuardian">
            <label class="field">
              <span class="label">Parent or guardian’s name</span>
              <input v-model="form.guardianName" required />
              <span v-if="fieldErrors.guardianName" class="error">{{ fieldErrors.guardianName }}</span>
            </label>
            <label class="check">
              <input v-model="form.guardianConsent" type="checkbox" />
              <span>My parent or guardian consents to this entry. <span v-if="fieldErrors.guardianConsent" class="error">{{ fieldErrors.guardianConsent }}</span></span>
            </label>
          </template>
          <label class="field">
            <span class="label">Short bio <span class="hint">(optional)</span></span>
            <textarea v-model="form.bio" maxlength="280" style="min-height: 96px" />
            <span v-if="fieldErrors.bio" class="error">{{ fieldErrors.bio }}</span>
          </label>
          <label class="check">
            <input v-model="form.showFullName" type="checkbox" />
            <span>Also show my full name next to my pen name on the public page.</span>
          </label>
          <label class="check">
            <input v-model="form.acceptRules" type="checkbox" />
            <span>I have read the <router-link to="/rules">rules</router-link>.</span>
          </label>
          <label class="check">
            <input v-model="form.acceptOriginal" type="checkbox" />
            <span>This will be my own writing, not a copy and not written for me by someone else.</span>
          </label>
          <label class="check">
            <input v-model="form.acceptPublic" type="checkbox" />
            <span>I agree to the <router-link to="/consent">consent notice</router-link>, including public display of a published entry.</span>
          </label>
          <p v-if="fieldErrors.consent" class="error">{{ fieldErrors.consent }}</p>
        </template>

        <button class="btn btn-primary btn-block" type="submit" :disabled="busy || (alreadyContestant && mode === 'contestant')">
          {{ busy ? 'Please wait…' : mode === 'contestant' ? 'Create contestant account' : 'Create reader account' }}
        </button>
      </form>
      <p class="hint" style="margin-top: 1rem">Already registered? <router-link to="/login">Sign in</router-link>.</p>
      <figure class="edition-close">
        <img :src="photos.leaning.src" :alt="photos.leaning.alt" loading="lazy" />
        <figcaption>Last edition · {{ photos.leaning.caption }}</figcaption>
      </figure>
    </template>
  </div>
</template>
