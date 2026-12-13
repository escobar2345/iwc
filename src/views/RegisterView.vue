<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import PageBanner from '../components/PageBanner.vue'
import { CATEGORIES, LEVELS, naira } from '../content/edition.js'
import { photos } from '../content/photos.js'
import { STATES } from '../content/states.js'
import { api } from '../lib/api.js'
import { ageYears } from '../lib/text.js'
import { refresh, session } from '../session.js'

const router = useRouter()
const busy = ref(false)
const error = ref('')
const fields = ref({})
const form = reactive({
  fullName: '', email: '', password: '', phone: '', institution: '', department: '',
  level: '', state: '', category: 'poetry', title: '', body: '', bio: '',
  dateOfBirth: '', guardianName: '', guardianPhone: '', guardianConsent: false,
  acceptRules: false, acceptPrivacy: false,
})
const age = computed(() => ageYears(form.dateOfBirth))
const needsGuardian = computed(() => age.value != null && age.value >= 16 && age.value < 18)

async function submit() {
  error.value = ''
  fields.value = {}
  busy.value = true
  try {
    await api.signUp({ ...form })
    await refresh()
    router.push('/dashboard')
  } catch (err) {
    fields.value = err.fields || {}
    error.value = err.fields ? '' : err.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <PageBanner :src="photos.mic.src" :alt="photos.mic.alt" kicker="IWC27" title="Register" :lede="`Students of Nigerian tertiary institutions. Fee ${naira(session.settings.feeNaira || 3000)}.`" />
  <div class="wrap narrow">
    <p v-if="!session.settings.registrationOpen" class="notice">Registration is closed. The planned window is 3 August to 3 October 2026.</p>
    <form @submit.prevent="submit">
      <p v-if="error || fields.form" class="error" role="alert">{{ error || fields.form }}</p>
      <label class="field"><span class="label">Full name</span><input v-model="form.fullName" required /><span v-if="fields.fullName" class="error">{{ fields.fullName }}</span></label>
      <label class="field"><span class="label">Email</span><input v-model="form.email" type="email" required /><span v-if="fields.email" class="error">{{ fields.email }}</span></label>
      <label class="field"><span class="label">Password</span><input v-model="form.password" type="password" minlength="8" required /><span v-if="fields.password" class="error">{{ fields.password }}</span></label>
      <label class="field"><span class="label">Phone</span><input v-model="form.phone" type="tel" placeholder="+234" required /><span v-if="fields.phone" class="error">{{ fields.phone }}</span></label>
      <label class="field"><span class="label">Date of birth</span><input v-model="form.dateOfBirth" type="date" required /><span v-if="fields.dateOfBirth" class="error">{{ fields.dateOfBirth }}</span><span v-else-if="age != null && age < 16" class="error">Writers must be at least 16.</span></label>
      <fieldset v-if="needsGuardian" class="card" style="padding: 1rem; margin-bottom: 0.9rem">
        <p class="kicker">Guardian</p>
        <p class="hint">Writers aged 16 or 17 need a parent or guardian to consent.</p>
        <label class="field"><span class="label">Guardian name</span><input v-model="form.guardianName" required /><span v-if="fields.guardianName" class="error">{{ fields.guardianName }}</span></label>
        <label class="field"><span class="label">Guardian phone</span><input v-model="form.guardianPhone" type="tel" required /><span v-if="fields.guardianPhone" class="error">{{ fields.guardianPhone }}</span></label>
        <label class="check"><input v-model="form.guardianConsent" type="checkbox" /><span>My parent or guardian consents to this registration.</span></label>
        <p v-if="fields.guardianConsent" class="error">{{ fields.guardianConsent }}</p>
      </fieldset>
      <label class="field"><span class="label">Institution</span><input v-model="form.institution" required /><span v-if="fields.institution" class="error">{{ fields.institution }}</span></label>
      <label class="field"><span class="label">Department or course</span><input v-model="form.department" required /></label>
      <label class="field"><span class="label">Level</span>
        <select v-model="form.level" required><option value="" disabled>Choose</option><option v-for="l in LEVELS" :key="l">{{ l }}</option></select>
      </label>
      <label class="field"><span class="label">State</span>
        <select v-model="form.state" required><option value="" disabled>Choose</option><option v-for="s in STATES" :key="s">{{ s }}</option></select>
      </label>
      <label class="field"><span class="label">Category</span>
        <select v-model="form.category"><option v-for="c in CATEGORIES" :key="c.id" :value="c.id">{{ c.name }}</option></select>
      </label>
      <label class="field"><span class="label">Entry title</span><input v-model="form.title" required /></label>
      <label class="field"><span class="label">Entry</span><textarea v-model="form.body" /><span v-if="fields.body" class="error">{{ fields.body }}</span></label>
      <label class="field"><span class="label">Short bio</span><textarea v-model="form.bio" style="min-height: 80px" /></label>
      <label class="check"><input v-model="form.acceptRules" type="checkbox" /><span>I accept the competition rules.</span></label>
      <label class="check"><input v-model="form.acceptPrivacy" type="checkbox" /><span>I have read the privacy notice.</span></label>
      <p v-if="fields.consent" class="error">{{ fields.consent }}</p>
      <button class="btn btn-primary btn-block" :disabled="busy">{{ busy ? 'Please wait…' : `Continue to payment · ${naira(session.settings.feeNaira || 3000)}` }}</button>
    </form>
  </div>
</template>
