<script setup>
import { categoryLabel, writerName } from '../lib/text.js'

defineProps({ entry: { type: Object, required: true } })
</script>

<template>
  <article class="card entry-card">
    <div class="top">
      <span class="kicker">{{ categoryLabel(entry.category) }}</span>
      <span class="votes"><b>{{ entry.voteCount }}</b> {{ entry.voteCount === 1 ? 'vote' : 'votes' }}</span>
    </div>
    <h3>{{ entry.title }}</h3>
    <p class="by">{{ writerName(entry) }}<span v-if="entry.authorState"> · {{ entry.authorState }}</span></p>
    <p class="excerpt">{{ entry.excerpt }}</p>
    <p class="hint" v-if="entry.inspiration">In conversation with {{ entry.inspiration }}</p>
    <router-link class="btn btn-primary" :to="`/e/${entry.publicCode}`">Read and vote</router-link>
  </article>
</template>
