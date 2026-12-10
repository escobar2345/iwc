<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../lib/api.js'
import { session, refresh } from '../session.js'

const route = useRoute()
const router = useRouter()
const open = ref(false)
const user = computed(() => session.user)

watch(() => route.fullPath, () => { open.value = false })
watch(open, (v) => { document.body.style.overflow = v ? 'hidden' : '' })

async function signOut() {
  const locked = !!route.meta.auth
  await api.signOut()
  await refresh()
  open.value = false
  if (locked) router.push('/')
}
</script>

<template>
  <header class="site-header">
    <div class="header-row">
      <router-link to="/" class="brand" aria-label="IWC home">
        <img src="/favicon.svg" alt="" width="36" height="36" />
        <span>
          <strong>IWC</strong>
          <small>IWC27</small>
        </span>
      </router-link>
      <nav class="desktop-nav" aria-label="Primary">
        <router-link to="/iwc27">IWC27</router-link>
        <router-link to="/contestants">Contestants</router-link>
        <router-link to="/results">Results</router-link>
        <router-link v-if="user" to="/dashboard">Dashboard</router-link>
        <router-link v-if="user && ['judge', 'admin'].includes(user.role)" to="/judge">Judges</router-link>
        <router-link v-if="user?.role === 'admin'" to="/admin">Admin</router-link>
        <router-link v-if="!user" to="/login">Sign in</router-link>
        <router-link v-if="!user" to="/register">Register</router-link>
        <button v-if="user" class="linkish" type="button" @click="signOut">Sign out</button>
      </nav>
      <div class="header-actions">
        <router-link v-if="!user" class="btn btn-primary slim" to="/login">Sign in</router-link>
        <router-link v-if="user?.role === 'admin'" class="btn btn-gold slim" to="/admin">Admin</router-link>
        <router-link v-else-if="user?.role === 'judge'" class="btn btn-primary slim" to="/judge">Score</router-link>
        <button class="menu-btn" type="button" :aria-expanded="open" aria-controls="site-menu" @click="open = !open">
          {{ open ? 'Close' : 'Menu' }}
        </button>
      </div>
    </div>
    <nav v-if="open" id="site-menu" class="sheet" aria-label="Mobile">
      <router-link to="/iwc27">IWC27</router-link>
      <router-link to="/contestants">Contestants</router-link>
      <router-link to="/results">Results</router-link>
      <router-link to="/faq">FAQ</router-link>
      <router-link to="/register">Register</router-link>
      <router-link v-if="user" to="/dashboard">Dashboard</router-link>
      <router-link v-if="user && ['judge', 'admin'].includes(user.role)" to="/judge">Judges</router-link>
      <router-link v-if="user?.role === 'admin'" to="/admin">Admin</router-link>
      <router-link v-if="!user" to="/login">Sign in</router-link>
      <button v-if="user" class="linkish" type="button" @click="signOut">Sign out</button>
      <p v-if="user" class="role-note">Signed in as {{ user.penName || user.fullName }}</p>
    </nav>
  </header>
</template>
