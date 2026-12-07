<script setup>
import { event } from '../content/event.js'
</script>

<template>
  <footer class="site-footer">
    <div class="wrap">
      <div class="foot-links">
        <router-link to="/rules">Rules</router-link>
        <router-link to="/consent">Consent</router-link>
        <router-link to="/entries">Vote</router-link>
        <router-link to="/results">Results</router-link>
        <a :href="`mailto:${event.contactEmail}`">Contact</a>
      </div>
      <p>© {{ event.year }} {{ event.name }}. Organised in {{ event.place }}. Entry is free.</p>
    </div>
  </footer>
</template>
