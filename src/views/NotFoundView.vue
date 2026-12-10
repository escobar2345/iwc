<script setup>
import PageBanner from '../components/PageBanner.vue'
import { photos } from '../content/photos.js'
</script>

<template>
  <PageBanner :src="photos.hall.src" :alt="photos.hall.alt" kicker="404" title="That page is not on the programme." />
  <div class="wrap narrow">
    <router-link class="btn btn-primary" to="/">Back to the start</router-link>
  </div>
</template>
