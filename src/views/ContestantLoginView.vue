<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import PageBanner from '../components/PageBanner.vue'
import { CONTESTANT_FIELD_LABELS, CONTESTANT_LOGIN_FIELDS } from '../content/edition.js'
import { photos } from '../content/photos.js'
import { api } from '../lib/api.js'
import { refresh } from '../session.js'

const router = useRouter()
const form = reactive({})
const error = ref('')
const busy = ref(false)

async function submit() {
  error.value = ''
  busy.value = true
  try {
    await api.signInContestant({ ...form })
    await refresh()
    router.push('/dashboard')
  } catch (err) {
    error.value = err.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <PageBanner :src="photos.hallListener.src" :alt="photos.hallListener.alt" kicker="Contestant" title="Sign in" lede="Use the details from your registration. This is not the staff password." />
  <div class="wrap narrow">
    <form @submit.prevent="submit">
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <label v-for="field in CONTESTANT_LOGIN_FIELDS" :key="field" class="field">
        <span class="label">{{ CONTESTANT_FIELD_LABELS[field] || field }}</span>
        <input v-model="form[field]" :autocomplete="field === 'phone' ? 'tel' : 'off'" required />
      </label>
      <button class="btn btn-primary btn-block" :disabled="busy" type="submit">{{ busy ? 'Checking…' : 'Open my dashboard' }}</button>
    </form>
    <p class="hint" style="margin-top: 1rem">Staff use <router-link to="/login">email and password</router-link>.</p>
  </div>
</template>
