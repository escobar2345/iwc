<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageBanner from '../components/PageBanner.vue'
import { photos } from '../content/photos.js'
import { api } from '../lib/api.js'
import { toast } from '../toast.js'

const route = useRoute()
const router = useRouter()
const password = ref('')
const busy = ref(false)
const error = ref('')

async function save() {
  error.value = ''
  busy.value = true
  try {
    await api.updatePassword({ token: route.query.token, password: password.value })
    toast('Password updated. Sign in with the new one.')
    router.push('/login')
  } catch (err) {
    error.value = err.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <PageBanner :src="photos.quiet.src" :alt="photos.quiet.alt" kicker="Account" title="Choose a new password" />
  <div class="wrap narrow">
    <form @submit.prevent="save">
      <p v-if="error" class="error">{{ error }}</p>
      <label class="field"><span class="label">New password</span><input v-model="password" type="password" minlength="8" required /></label>
      <button class="btn btn-primary btn-block" :disabled="busy">{{ busy ? 'Saving…' : 'Update password' }}</button>
    </form>
  </div>
</template>
