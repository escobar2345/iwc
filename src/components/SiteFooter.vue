<script setup>
import { event } from '../content/event.js'
import { session } from '../session.js'
</script>

<template>
  <footer class="site-footer">
    <div class="wrap">
      <div class="foot-links">
        <router-link to="/iwc27">IWC27</router-link>
        <router-link to="/contestants">Contestants</router-link>
        <router-link to="/rules">Rules</router-link>
        <router-link to="/faq">FAQ</router-link>
        <router-link to="/gallery">Gallery</router-link>
        <a :href="`mailto:${session.settings.contactEmail || event.contactEmail}`">Contact</a>
      </div>
      <p>© {{ event.year }} {{ event.name }}. IWC27 · Ink and Infinity. For students of Nigerian tertiary institutions.</p>
    </div>
  </footer>
</template>
