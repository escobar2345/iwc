<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import PageBanner from '../components/PageBanner.vue'
import { photos } from '../content/photos.js'
import { api } from '../lib/api.js'
import { categoryLabel, shareText, writerName } from '../lib/text.js'
import { onIwc, session } from '../session.js'
import { toast } from '../toast.js'

const route = useRoute()
const entry = ref(null)
const missing = ref(false)
const busy = ref(false)
const error = ref('')
const copied = ref(false)
const pulse = ref(false)
const canShare = typeof navigator !== 'undefined' && !!navigator.share

const code = computed(() => route.params.code)
const voted = computed(() => entry.value && session.voteIds.includes(entry.value.id))
const mine = computed(() => entry.value && session.user && entry.value.authorId === session.user.id)
const url = computed(() => (typeof location === 'undefined' || !entry.value ? '' : `${location.origin}/e/${entry.value.publicCode}`))
const wa = computed(() => `https://wa.me/?text=${encodeURIComponent(`${shareText(entry.value)} ${url.value}`)}`)

async function load() {
  missing.value = false
  const row = await api.getByCode(code.value)
  if (!row) {
    entry.value = null
    missing.value = true
    return
  }
  if (entry.value && row.voteCount !== entry.value.voteCount) {
    pulse.value = true
    setTimeout(() => { pulse.value = false }, 700)
  }
  entry.value = row
  if (row.title) document.title = `${row.title} · IWC 2026`
}

async function vote() {
  error.value = ''
  busy.value = true
  try {
    const res = await api.vote(entry.value.id)
    if (res?.vote_count != null) entry.value.voteCount = res.vote_count
    if (res?.voteCount != null) entry.value.voteCount = res.voteCount
    if (!session.voteIds.includes(entry.value.id)) session.voteIds.push(entry.value.id)
    toast('Your vote is in. Thank you.')
  } catch (err) {
    error.value = err.message
  } finally {
    busy.value = false
  }
}

async function nativeShare() {
  try {
    await navigator.share({ title: entry.value.title, text: shareText(entry.value), url: url.value })
  } catch {
    /* dismissed */
  }
}

async function copy() {
  try {
    await navigator.clipboard.writeText(url.value)
    copied.value = true
    toast('Link copied.')
  } catch {
    copied.value = false
  }
}

let stop = () => {}
onMounted(() => {
  load()
  stop = onIwc((ev) => {
    if (!ev || ['vote', 'entry', 'hydrate'].includes(ev.type)) load()
  })
})
onUnmounted(() => stop())
watch(code, load)
</script>

<template>
  <PageBanner v-if="entry" :src="photos.attentive.src" :alt="photos.attentive.alt" :kicker="`${categoryLabel(entry.category)} · ${entry.publicCode}`" :title="entry.title" />
  <div class="wrap" v-if="entry">
    <div class="read-layout">
      <article>
        <p class="by">{{ writerName(entry) }}<span v-if="entry.authorState"> · {{ entry.authorState }}</span></p>
        <p v-if="entry.inspiration" class="notice">In conversation with {{ entry.inspiration }}</p>
        <div v-if="entry.status !== 'published'" class="notice">This entry is not on the public list ({{ entry.status }}). You can see it because of your role.</div>
        <div class="prose" :class="{ poem: entry.category === 'poem' }">{{ entry.body }}</div>
      </article>
      <aside class="card vote-card dock">
        <p class="kicker">Live count</p>
        <p class="vote-num" :class="{ tick: pulse }" aria-live="polite">{{ entry.voteCount }}</p>
        <p class="hint">{{ entry.voteCount === 1 ? 'vote' : 'votes' }}</p>
        <p v-if="!session.settings.votingOpen" class="notice">Voting is closed.</p>
        <p v-else-if="mine" class="hint">This is your entry, so you can’t vote for it. Share the link.</p>
        <p v-else-if="voted" class="notice good">You voted for this entry.</p>
        <p v-else-if="entry.status !== 'published'" class="hint">Votes open when the desk publishes it.</p>
        <button
          v-else-if="session.user"
          class="btn btn-primary btn-block"
          type="button"
          :disabled="busy"
          @click="vote"
        >{{ busy ? 'Saving…' : 'Vote' }}</button>
        <router-link v-else class="btn btn-primary btn-block" :to="`/login?next=/e/${entry.publicCode}`">Sign in to vote</router-link>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <p class="hint" style="margin-top: 0.7rem">One vote per account. Judges still count for 60% of the result.</p>
        <div class="row-actions">
          <a class="btn btn-ghost slim" :href="wa" target="_blank" rel="noopener">WhatsApp</a>
          <button v-if="canShare" class="btn btn-ghost slim" type="button" @click="nativeShare">Share</button>
          <button class="btn btn-ghost slim" type="button" @click="copy">{{ copied ? 'Copied' : 'Copy link' }}</button>
        </div>
        <input class="linkbox" readonly :value="url" aria-label="Vote link" @focus="($event.target).select()" />
      </aside>
    </div>
  </div>
  <div v-else-if="missing" class="wrap narrow">
    <h1 class="page-title">No entry with that link</h1>
    <p class="lead">It may be a draft, or the code may be wrong.</p>
    <router-link class="btn btn-primary" to="/entries">Browse entries</router-link>
  </div>
</template>
