<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import SiteHeader from './components/SiteHeader.vue'
import SiteFooter from './components/SiteFooter.vue'
import { photoFor } from './content/photos.js'
import { api } from './lib/api.js'
import { toasts } from './toast.js'

const route = useRoute()
const demo = computed(() => api.mode === 'demo')
const docked = computed(() => route.name === 'contestant')
const shot = computed(() => photoFor(route.name))
</script>

<template>
  <div class="scene" aria-hidden="true">
    <img class="scene-photo" :src="shot.src" alt="" :style="{ objectPosition: shot.position || 'center 22%' }" />
    <div class="scene-shade"></div>
  </div>
  <a class="skip" href="#content">Skip to content</a>
  <div v-if="demo" class="demo-banner">
    <strong>Demo preview.</strong>
    Sample writers and votes stay in this browser only. They are not the live competition.
  </div>
  <SiteHeader />
  <p v-if="route.query.denied" class="notice wrap denied" role="status">
    That page is for the {{ route.query.denied }}. Sign in with the matching account.
  </p>
  <main id="content" :class="{ 'pad-dock': docked }">
    <RouterView />
  </main>
  <SiteFooter />
  <p class="scene-credit">Last edition · {{ shot.caption }}</p>
  <div class="toasts" aria-live="polite">
    <div v-for="t in toasts" :key="t.id" class="toast">{{ t.message }}</div>
  </div>
</template>
