<script setup>
import { onMounted, ref } from 'vue'
import PageBanner from '../components/PageBanner.vue'
import { photos } from '../content/photos.js'
import { api } from '../lib/api.js'
import { event } from '../content/event.js'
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
</script>

<template>
  <PageBanner :src="photos.audience.src" :alt="photos.audience.alt" :kicker="event.year" title="Results" lede="Published only when the desk opens this page." />
  <div class="wrap narrow">
    <p v-if="failed" class="error">{{ failed }}</p>
    <template v-else-if="board && !board.published">
      <p class="lead">Results are planned for {{ event.dates[3].value }}. The desk has not published them yet.</p>
      <p v-if="session.user?.role === 'admin'" class="notice">You are seeing the admin preview below. Readers will not see it until you open the results page.</p>
    </template>
    <p v-else-if="board?.published" class="lead">
      Each score combines public votes ({{ event.weights.vote }}%) and the judging panel ({{ event.weights.judge }}%).
    </p>

    <template v-if="board && (board.published || session.user?.role === 'admin')">
      <section v-for="block in [['Poetry', board.poetry], ['Short story', board.story]]" :key="block[0]" class="section">
        <h2>{{ block[0] }}</h2>
        <article v-for="(row, i) in block[1]" :key="row.id" class="card person">
          <div class="spread">
            <h3>{{ i + 1 }}. {{ row.title }}</h3>
            <span class="mono">{{ row.combined == null ? '—' : row.combined.toFixed(1) }}</span>
          </div>
          <p class="hint">{{ row.authorPenName }}<span v-if="row.authorState"> · {{ row.authorState }}</span></p>
          <p class="hint">{{ row.voteCount }} votes · {{ row.judgeCount ? `judges ${row.judgeAvg.toFixed(1)} / 10` : 'awaiting judges' }}</p>
          <router-link :to="`/e/${row.publicCode}`">Read</router-link>
        </article>
        <p v-if="!block[1]?.length" class="hint">No published entries in this category yet.</p>
      </section>
    </template>
  </div>
</template>
