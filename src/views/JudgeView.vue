<script setup>
import { onMounted, reactive, ref } from 'vue'
import PageBanner from '../components/PageBanner.vue'
import { photos } from '../content/photos.js'
import { rubric } from '../content/event.js'
import { api } from '../lib/api.js'
import { categoryLabel, writerName } from '../lib/text.js'
import { toast } from '../toast.js'

const queue = ref([])
const selected = ref(null)
const busy = ref(false)
const error = ref('')
const form = reactive({ craft: 7, originality: 7, theme: 7, language: 7, comment: '' })

async function load() {
  queue.value = await api.judgeQueue()
  if (selected.value) {
    const fresh = queue.value.find((e) => e.id === selected.value.id)
    if (fresh) select(fresh, false)
  }
}

function select(entry, scroll = true) {
  selected.value = entry
  const s = entry.myScore
  form.craft = s?.craft ?? 7
  form.originality = s?.originality ?? 7
  form.theme = s?.theme ?? 7
  form.language = s?.language ?? 7
  form.comment = s?.comment ?? ''
  if (scroll) {
    requestAnimationFrame(() => document.getElementById('scorecard')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }
}

async function save() {
  error.value = ''
  busy.value = true
  try {
    await api.saveScore({ entryId: selected.value.id, ...form })
    toast('Score saved.')
    await load()
  } catch (err) {
    error.value = err.message
  } finally {
    busy.value = false
  }
}

onMounted(load)
</script>

<template>
  <PageBanner :src="photos.panel.src" :alt="photos.panel.alt" kicker="Panel" title="Score the work" lede="1 to 10. You see your own scores, not another judge’s." />
  <div class="wrap">
    <div class="cards" style="margin-top: 1rem">
      <button
        v-for="entry in queue"
        :key="entry.id"
        class="card"
        type="button"
        style="text-align: left"
        @click="select(entry)"
      >
        <div class="spread">
          <span class="kicker">{{ categoryLabel(entry.category) }}</span>
          <span class="hint">{{ entry.myScore ? 'Scored' : 'Needs a score' }}</span>
        </div>
        <h3>{{ entry.title }}</h3>
        <p class="by">{{ writerName(entry) }}</p>
      </button>
    </div>
    <p v-if="!queue.length" class="notice">Nothing is waiting for a score.</p>

    <form v-if="selected" id="scorecard" class="card" style="padding: 1rem; margin-top: 1rem" @submit.prevent="save">
      <p class="kicker">{{ categoryLabel(selected.category) }} · in conversation with {{ selected.inspiration }}</p>
      <h2>{{ selected.title }}</h2>
      <p class="by">{{ writerName(selected) }}</p>
      <div class="prose" :class="{ poem: selected.category === 'poem' }" style="max-height: 50vh; overflow: auto; margin-bottom: 0.8rem">{{ selected.body }}</div>
      <label v-for="part in rubric" :key="part.key" class="score-line">
        <span><strong style="font-family: var(--sans); font-size: 1rem">{{ part.label }}</strong><br /><span class="hint">{{ part.hint }}</span></span>
        <strong>{{ form[part.key] }}</strong>
        <input v-model.number="form[part.key]" type="range" min="1" max="10" step="1" />
      </label>
      <label class="field">
        <span class="label">Note for the desk</span>
        <textarea v-model="form.comment" maxlength="800" style="min-height: 100px" />
      </label>
      <p v-if="error" class="error">{{ error }}</p>
      <button class="btn btn-primary btn-block" :disabled="busy" type="submit">{{ busy ? 'Saving…' : 'Save score' }}</button>
    </form>
    <figure class="edition-close">
      <img :src="photos.mic.src" :alt="photos.mic.alt" loading="lazy" />
      <figcaption>Last edition · {{ photos.mic.caption }}</figcaption>
    </figure>
  </div>
</template>
