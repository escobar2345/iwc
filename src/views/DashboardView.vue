<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import PageBanner from '../components/PageBanner.vue'
import { photos } from '../content/photos.js'
import { api } from '../lib/api.js'
import { categoryLabel, shareText, statusLabel } from '../lib/text.js'
import { onIwc, session } from '../session.js'
import { toast } from '../toast.js'

const entry = ref(null)
const busy = ref(false)

async function load() {
  const data = await api.dashboard()
  entry.value = data.entry
}
let stop = () => {}
onMounted(() => {
  load()
  stop = onIwc((ev) => {
    if (!ev || ['entry', 'vote', 'hydrate', 'profile'].includes(ev.type)) load()
  })
})
onUnmounted(() => stop())

const link = () => (entry.value ? `${location.origin}/e/${entry.value.publicCode}` : '')

async function copy() {
  try {
    await navigator.clipboard.writeText(link())
    toast('Link copied.')
  } catch {
    toast('Select the link on your public page and copy it.')
  }
}

async function onPhoto(ev) {
  const file = ev.target.files?.[0]
  ev.target.value = ''
  if (!file) return
  busy.value = true
  try {
    await api.uploadAvatar(file)
    toast('Photo saved.')
  } catch (err) {
    toast(err.message)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <PageBanner :src="photos.frontRow.src" :alt="photos.frontRow.alt" kicker="Your account" :title="session.user?.penName || session.user?.fullName || 'Dashboard'" />
  <div class="wrap narrow">
    <p class="muted">{{ session.user?.email }} · {{ session.user?.role }}</p>

    <p v-if="session.user && !session.user.emailConfirmed" class="notice bad">
      Confirm your email before your vote will count. Check your inbox.
    </p>
    <p v-if="session.user?.banned" class="notice bad">This account is suspended. Contact the organisers.</p>

    <section v-if="session.user?.role === 'voter'" class="card" style="padding: 1rem; margin-top: 1rem">
      <h2>You’re signed in as a reader</h2>
      <p class="muted" style="margin: 0.4rem 0 0.8rem">You can vote. Register as a contestant if you want to submit work.</p>
      <router-link class="btn btn-primary" to="/register?as=contestant">Register as a contestant</router-link>
    </section>

    <section v-else-if="!entry" class="card" style="padding: 1rem; margin-top: 1rem">
      <h2>No entry yet</h2>
      <p class="muted" style="margin: 0.4rem 0 0.8rem">One poem or one short story. You can save a draft and come back.</p>
      <router-link class="btn btn-primary" to="/submit">Start your entry</router-link>
    </section>

    <section v-else class="card" style="padding: 1rem; margin-top: 1rem">
      <p class="kicker">{{ categoryLabel(entry.category) }}</p>
      <h2>{{ entry.title || 'Untitled draft' }}</h2>
      <p class="muted">{{ statusLabel(entry.status) }}<span v-if="entry.status === 'published'"> · {{ entry.voteCount }} votes</span></p>
      <p v-if="entry.inspiration" class="hint" style="margin-top: 0.4rem">In conversation with {{ entry.inspiration }}</p>
      <div class="row-actions">
        <router-link v-if="['draft', 'submitted'].includes(entry.status)" class="btn btn-primary" to="/submit">Continue writing</router-link>
        <router-link v-if="entry.status === 'published'" class="btn btn-primary" :to="`/e/${entry.publicCode}`">Open public page</router-link>
        <button v-if="entry.status === 'published'" class="btn btn-ghost" type="button" @click="copy">Copy vote link</button>
        <a v-if="entry.status === 'published'" class="btn btn-ghost" :href="`https://wa.me/?text=${encodeURIComponent(shareText(entry) + ' ' + link())}`" target="_blank" rel="noopener">WhatsApp</a>
      </div>
      <p v-if="entry.status === 'submitted'" class="hint">The desk still has to publish this before readers can vote.</p>
      <p v-if="entry.status === 'published'" class="hint">The public page is locked. Ask the desk if you need a correction.</p>
    </section>

    <section class="section">
      <h2>Photo</h2>
      <p class="hint">Optional. JPEG, PNG, or WebP, under 400KB.</p>
      <img v-if="session.user?.avatarUrl" :src="session.user.avatarUrl" alt="" style="width: 72px; height: 72px; object-fit: cover; border-radius: 50%; margin: 0.6rem 0" />
      <label class="btn btn-ghost">
        {{ busy ? 'Saving…' : 'Upload photo' }}
        <input type="file" accept="image/jpeg,image/png,image/webp" hidden @change="onPhoto" />
      </label>
    </section>
  </div>
</template>
