<script setup>
import { onMounted, reactive, ref } from 'vue'
import PageBanner from '../components/PageBanner.vue'
import { photos } from '../content/photos.js'
import { api } from '../lib/api.js'
import { categoryLabel } from '../lib/text.js'
import { toast } from '../toast.js'

const queue = ref([])
const rubric = ref([])
const selected = ref(null)
const marks = reactive({})
const comment = ref('')
const conflict = ref(false)
const busy = ref(false)

async function load() {
  rubric.value = await api.rubric()
  queue.value = await api.judgeQueue()
  finalised.value = queue.value.some((row) => row.myScore?.finalised)
  for (const r of rubric.value) if (marks[r.key] == null) marks[r.key] = 0
}
function open(row) {
  selected.value = row
  for (const r of rubric.value) marks[r.key] = row.myScore?.marks?.[r.key] ?? 0
  comment.value = row.myScore?.comment || ''
  conflict.value = !!row.myScore?.conflict
}
const finalised = ref(false)
async function finalise() {
  if (!window.confirm('Submit final scores? You will not be able to change them.')) return
  busy.value = true
  try {
    await api.finaliseMyScores()
    finalised.value = true
    toast('Final scores submitted.')
    await load()
  } catch (err) { toast(err.message) } finally { busy.value = false }
}
async function save() {
  busy.value = true
  try {
    await api.saveScore({ contestantId: selected.value.id, marks: { ...marks }, comment: comment.value, conflict: conflict.value })
    toast('Score saved.')
    await load()
    const fresh = queue.value.find((q) => q.id === selected.value.id)
    if (fresh) open(fresh)
  } catch (err) { toast(err.message) } finally { busy.value = false }
}
onMounted(load)
</script>

<template>
  <PageBanner :src="photos.panel.src" :alt="photos.panel.alt" kicker="Panel" title="Score the work" lede="You see your own card. Other judges’ scores stay with the desk." />
  <div class="wrap">
    <div class="cta-row" style="margin-top: 0">
      <button class="btn btn-gold" type="button" :disabled="busy || finalised" @click="finalise">{{ finalised ? 'Scores locked' : 'Submit final scores' }}</button>
    </div>
    <article v-for="row in queue" :key="row.id" class="card person">
      <div class="spread"><span class="kicker">{{ categoryLabel(row.category) }}</span><span class="hint">{{ row.myScore?.finalised ? 'Final' : row.myScore ? 'Scored' : 'Needs a score' }}</span></div>
      <h3>{{ row.title }}</h3>
      <p class="by">{{ row.fullName }} · {{ row.code }}</p>
      <button class="btn btn-ghost slim" type="button" @click="open(row)">Open scorecard</button>
    </article>
    <form v-if="selected" class="card" style="padding: 1rem; margin-top: 1rem" @submit.prevent="save">
      <h2>{{ selected.title }}</h2>
      <p class="by">{{ selected.fullName }}</p>
      <div class="prose" style="max-height: 40vh; overflow: auto">{{ selected.body }}</div>
      <label v-for="r in rubric" :key="r.key" class="score-line">
        <span>{{ r.label }} <span class="hint">max {{ r.max }}</span></span>
        <strong>{{ marks[r.key] }}</strong>
        <input v-model.number="marks[r.key]" type="range" :max="r.max" min="0" step="1" :disabled="finalised" />
      </label>
      <label class="field"><span class="label">Private note</span><textarea v-model="comment" style="min-height: 80px" /></label>
      <label class="check"><input v-model="conflict" type="checkbox" /><span>I declare a conflict and should be reassigned.</span></label>
      <button class="btn btn-primary btn-block" :disabled="busy || finalised">{{ finalised ? 'Scores locked' : busy ? 'Saving…' : 'Save score' }}</button>
    </form>
  </div>
</template>
