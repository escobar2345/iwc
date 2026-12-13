<script setup>
import { computed, onMounted, ref } from 'vue'
import PageBanner from '../components/PageBanner.vue'
import { CATEGORIES } from '../content/edition.js'
import { photos } from '../content/photos.js'
import { api } from '../lib/api.js'
import { event } from '../content/event.js'
import { categoryLabel } from '../lib/text.js'
import { session } from '../session.js'

const board = ref(null)
const failed = ref('')

onMounted(async () => {
  try {
    board.value = await api.results({ preview: session.user?.role === 'admin' })
  } catch (err) {
    failed.value = err.message
  }
})

const daysLeft = computed(() => {
  const target = new Date('2027-02-12T09:00:00+01:00').getTime()
  return Math.max(0, Math.ceil((target - Date.now()) / 86400000))
})

const groups = computed(() => {
  const rows = board.value?.rows || []
  return CATEGORIES.map((cat) => ({
    ...cat,
    rows: rows.filter((row) => row.category === cat.id),
  })).filter((cat) => cat.rows.length)
})
</script>

<template>
  <PageBanner :src="photos.frontRow.src" :alt="photos.frontRow.alt" :kicker="event.year" title="Results" lede="Published only when the desk opens this page." />
  <div class="wrap narrow">
    <p v-if="failed" class="error">{{ failed }}</p>
    <template v-else-if="board && !board.published">
      <article class="card countdown">
        <b>{{ daysLeft }}</b>
        <div>
          <p class="kicker">Results coming</p>
          <h2>{{ event.competitionDate }}</h2>
          <p class="muted">Days until the competition date. The desk publishes this page when the table is ready.</p>
        </div>
      </article>
      <div class="score-split">
        <article class="card"><strong>{{ Math.round((session.settings.judgeWeight ?? 0.6) * 100) }}%</strong><span class="hint">Judges</span><p class="hint">The panel scores on the rubric. Judges do not see one another's marks.</p></article>
        <article class="card"><strong>{{ Math.round((session.settings.voteWeight ?? 0.4) * 100) }}%</strong><span class="hint">Paid votes</span><p class="hint">A vote counts after payment is verified. That share is 40% when the desk leaves the brief's split in place.</p></article>
      </div>
      <ol>
        <li>Writers are published by the desk.</li>
        <li>Supporters buy votes. Judges score in private.</li>
        <li>The desk confirms the {{ Math.round((session.settings.judgeWeight ?? 0.6) * 100) }}/{{ Math.round((session.settings.voteWeight ?? 0.4) * 100) }} table and opens this page.</li>
      </ol>
      <p v-if="session.user?.role === 'admin'" class="notice">You are seeing the admin preview below. Readers will not see it until you open the results page.</p>
    </template>
    <p v-else-if="board?.published" class="lead">
      Each score combines the judging panel ({{ Math.round((session.settings.judgeWeight ?? 0.6) * 100) }}%) and paid public votes ({{ Math.round((session.settings.voteWeight ?? 0.4) * 100) }}%).
    </p>

    <template v-if="board && (board.published || session.user?.role === 'admin')">
      <section v-for="cat in groups" :key="cat.id" class="section">
        <h2>{{ cat.name }}</h2>
        <article v-for="(row, i) in cat.rows" :key="row.id" class="card person">
          <div class="spread">
            <h3>{{ i + 1 }}. {{ row.title }}</h3>
            <span class="mono">{{ row.final == null ? '—' : row.final.toFixed(1) }}</span>
          </div>
          <p class="hint">{{ row.fullName }} · {{ categoryLabel(row.category) }}</p>
          <p class="hint">{{ row.voteUnits }} paid votes · {{ row.judgePoints == null ? 'awaiting judges' : `judges ${row.judgePoints.toFixed(1)}` }}</p>
          <router-link class="btn btn-ghost slim" :to="`/contestants/${row.code}`">Read</router-link>
        </article>
      </section>
      <p v-if="!groups.length" class="notice">No published contestants yet.</p>
    </template>
  </div>
</template>
