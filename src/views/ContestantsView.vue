<script setup>
import { computed, onMounted, ref } from 'vue'
import PageBanner from '../components/PageBanner.vue'
import { CATEGORIES } from '../content/edition.js'
import { photos } from '../content/photos.js'
import { api } from '../lib/api.js'
import { categoryLabel } from '../lib/text.js'
import { onIwc, session } from '../session.js'

const rows = ref([])
const category = ref('all')
const q = ref('')
async function load() { rows.value = await api.listPublic() }
onMounted(() => { load(); onIwc((ev) => { if (!ev || ev.type === 'vote' || ev.type === 'entry') load() }) })
const shown = computed(() => rows.value.filter((r) => (category.value === 'all' || r.category === category.value) && (!q.value || `${r.fullName} ${r.institution} ${r.title}`.toLowerCase().includes(q.value.toLowerCase()))))
</script>

<template>
  <PageBanner :src="photos.hall.src" :alt="photos.hall.alt" kicker="IWC27" title="Contestants" lede="Approved writers the desk has published." />
  <div class="wrap">
    <div class="filters">
      <input v-model="q" type="search" placeholder="Name, school, or title" aria-label="Search contestants" />
      <select v-model="category" aria-label="Category"><option value="all">All categories</option><option v-for="c in CATEGORIES" :key="c.id" :value="c.id">{{ c.name }}</option></select>
    </div>
    <article v-for="c in shown" :key="c.id" class="card person">
      <p class="kicker">{{ categoryLabel(c.category) }} · {{ c.code }}</p>
      <h3>{{ c.title }}</h3>
      <p class="by">{{ c.fullName }} · {{ c.institution }}</p>
      <p v-if="session.settings.showVoteCounts" class="hint">{{ c.voteUnits }} paid votes</p>
      <router-link class="btn btn-primary slim" :to="`/contestants/${c.code}`">Profile and vote</router-link>
    </article>
    <p v-if="!shown.length" class="notice">No published contestants match.</p>
  </div>
</template>
