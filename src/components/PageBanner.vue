<script setup>
defineProps({
  src: { type: String, default: '' },
  alt: { type: String, default: '' },
  kicker: { type: String, default: '' },
  title: { type: String, required: true },
  lede: { type: String, default: '' },
})
</script>

<template>
  <header class="page-banner">
    <div class="page-banner-copy">
      <p v-if="kicker" class="eyebrow"><span class="gold-rule" aria-hidden="true"></span>{{ kicker }}</p>
      <h1 class="page-title">{{ title }}</h1>
      <p v-if="lede" class="dek">{{ lede }}</p>
      <slot />
    </div>
  </header>
</template>
