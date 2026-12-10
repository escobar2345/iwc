<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import EntryCard from '../components/EntryCard.vue'
import PageBanner from '../components/PageBanner.vue'
import { photos } from '../content/photos.js'
import { api } from '../lib/api.js'
import { onIwc } from '../session.js'

const all = ref([])
const q = ref('')
const category = ref('all')
const sort = ref('top')
const shown = ref(8)

async function load() {
  all.value = await api.listPublished()
}
let stop = () => {}
onMounted(() => {
  load()
  stop = onIwc((ev) => {
    if (!ev || ['vote', 'entry', 'hydrate'].includes(ev.type)) load()
  })
})
onUnmounted(() => stop())

const filtered = computed(() => {
  const query = q.value.trim().toLowerCase()
  let rows = all.value.filter((e) => category.value === 'all' || e.category === category.value)
  if (query) {
    rows = rows.filter((e) =>
      [e.title, e.authorPenName, e.authorPublicName, e.inspiration, e.excerpt]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(query)),
    )
  }
  rows = [...rows].sort((a, b) => {
    if (sort.value === 'new') return String(b.submittedAt || '').localeCompare(String(a.submittedAt || ''))
    return b.voteCount - a.voteCount || a.title.localeCompare(b.title)
  })
  return rows
})
</script>

<template>
  <PageBanner :src="photos.hall.src" :alt="photos.hall.alt" kicker="Public list" title="Vote for a writer" lede="Read the piece. Vote once. The count updates live." />
  <div class="wrap">
    <div class="filters">
      <input v-model="q" type="search" placeholder="Search title, writer, or source" aria-label="Search entries" />
      <select v-model="category" aria-label="Category">
        <option value="all">All categories</option>
        <option value="poem">Poetry</option>
        <option value="story">Short story</option>
      </select>
      <select v-model="sort" aria-label="Sort">
        <option value="top">Most votes</option>
        <option value="new">Newest</option>
      </select>
    </div>
    <div v-if="filtered.length" class="cards">
      <EntryCard v-for="entry in filtered.slice(0, shown)" :key="entry.id" :entry="entry" />
    </div>
    <p v-else class="notice">No entries match that search.</p>
    <button v-if="shown < filtered.length" class="btn btn-ghost" style="margin-top: 0.8rem" type="button" @click="shown += 8">Show more</button>
    <figure class="edition-close">
      <img :src="photos.attentive.src" :alt="photos.attentive.alt" loading="lazy" />
      <figcaption>Last edition · {{ photos.attentive.caption }}</figcaption>
    </figure>
  </div>
</template>
