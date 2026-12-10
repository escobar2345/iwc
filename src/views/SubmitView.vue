<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import PageBanner from '../components/PageBanner.vue'
import { photos } from '../content/photos.js'
import { LIMITS } from '../lib/limits.js'
import { api } from '../lib/api.js'
import { countLines, countWords, statusLabel } from '../lib/text.js'
import { session } from '../session.js'
import { toast } from '../toast.js'

const router = useRouter()
const loaded = ref(false)
const locked = ref(false)
const status = ref('draft')
const busy = ref(false)
const formError = ref('')
const fieldErrors = ref({})
const form = reactive({
  title: '',
  category: 'poem',
  inspiration: '',
  body: '',
  original: false,
})

const words = computed(() => countWords(form.body))
const lines = computed(() => countLines(form.body))
const over = computed(() => {
  if (form.category === 'poem') return words.value > LIMITS.poem.maxWords || lines.value > LIMITS.poem.maxLines
  return words.value > LIMITS.story.maxWords
})

onMounted(async () => {
  const data = await api.dashboard()
  if (data.entry) {
    form.title = data.entry.title
    form.category = data.entry.category || 'poem'
    form.inspiration = data.entry.inspiration
    form.body = data.entry.body
    status.value = data.entry.status
    locked.value = ['published', 'hidden', 'disqualified'].includes(data.entry.status)
  }
  loaded.value = true
})

async function save(submit) {
  formError.value = ''
  fieldErrors.value = {}
  busy.value = true
  try {
    const entry = await api.saveEntry({
      ...form,
      submit,
      asDraft: !submit,
      original: form.original,
    })
    status.value = entry.status
    toast(submit ? (entry.status === 'published' ? 'Published.' : 'Submitted to the desk.') : 'Draft saved.')
    if (submit) router.push('/dashboard')
  } catch (err) {
    fieldErrors.value = err.fields || {}
    formError.value = err.fields ? Object.values(err.fields)[0] : err.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <PageBanner :src="photos.leaning.src" :alt="photos.leaning.alt" kicker="One entry" :title="status === 'submitted' ? 'Update your entry' : 'Write your entry'" lede="A poem or a short story. Name the text it answers." />
  <div class="wrap narrow">
    <p v-if="!session.settings.submissionsOpen" class="notice">Submissions are closed.</p>
    <div v-else-if="locked" class="notice">
      This entry is {{ statusLabel(status).toLowerCase() }} and locked.
      <router-link v-if="status === 'published'" to="/dashboard"> See your vote link.</router-link>
    </div>
    <form v-else-if="loaded" @submit.prevent="save(true)">
      <p v-if="formError" class="error" role="alert">{{ formError }}</p>
      <div class="seg">
        <button type="button" :class="{ on: form.category === 'poem' }" @click="form.category = 'poem'">Poetry</button>
        <button type="button" :class="{ on: form.category === 'story' }" @click="form.category = 'story'">Short story</button>
      </div>
      <p v-if="fieldErrors.category" class="error">{{ fieldErrors.category }}</p>
      <label class="field">
        <span class="label">Title</span>
        <input v-model="form.title" maxlength="120" required />
        <span v-if="fieldErrors.title" class="error">{{ fieldErrors.title }}</span>
      </label>
      <label class="field">
        <span class="label">In conversation with</span>
        <span class="hint">Name the proverb, book, poem, song, scripture, or speech.</span>
        <input v-model="form.inspiration" maxlength="160" required />
        <span v-if="fieldErrors.inspiration" class="error">{{ fieldErrors.inspiration }}</span>
      </label>
      <label class="field">
        <span class="label">The piece</span>
        <textarea v-model="form.body" :placeholder="form.category === 'poem' ? 'Line breaks are kept.' : 'Write the story here.'" />
        <span class="meter" :class="{ over }">
          <template v-if="form.category === 'poem'">{{ words }} / {{ LIMITS.poem.maxWords }} words · {{ lines }} / {{ LIMITS.poem.maxLines }} lines</template>
          <template v-else>{{ words }} / {{ LIMITS.story.minWords }}–{{ LIMITS.story.maxWords }} words</template>
        </span>
        <span v-if="fieldErrors.body" class="error">{{ fieldErrors.body }}</span>
      </label>
      <label class="check">
        <input v-model="form.original" type="checkbox" />
        <span>This writing is my own.</span>
      </label>
      <p v-if="fieldErrors.original" class="error">{{ fieldErrors.original }}</p>
      <div class="row-actions">
        <button class="btn btn-ghost" type="button" :disabled="busy" @click="save(false)">Save draft</button>
        <button class="btn btn-primary" type="submit" :disabled="busy">{{ busy ? 'Saving…' : status === 'submitted' ? 'Update submission' : 'Submit to the desk' }}</button>
      </div>
      <p class="hint">Nothing is public until the desk publishes it. Saving a draft takes a submitted piece out of review.</p>
    </form>
    <figure class="edition-close">
      <img :src="photos.audience.src" :alt="photos.audience.alt" loading="lazy" />
      <figcaption>Last edition · {{ photos.audience.caption }}</figcaption>
    </figure>
  </div>
</template>
