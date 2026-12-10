<script setup>
defineProps({
  src: { type: String, required: true },
  alt: { type: String, required: true },
  kicker: { type: String, default: '' },
  title: { type: String, required: true },
  lede: { type: String, default: '' },
})
</script>

<template>
  <header class="page-banner">
    <img :src="src" :alt="alt" />
    <div class="page-banner-shade" aria-hidden="true"></div>
    <div class="page-banner-copy">
      <p v-if="kicker" class="eyebrow">{{ kicker }}</p>
      <h1 class="page-title">{{ title }}</h1>
      <p v-if="lede" class="dek">{{ lede }}</p>
      <slot />
    </div>
  </header>
</template>
