<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

defineProps({
  src: { type: String, required: true },
  alt: { type: String, default: '' },
})

const el = ref(null)
const shown = ref(false)
let gallery
let poll

function shouldShow() {
  const node = el.value
  if (!node) return false
  const strip = node.closest('.gallery')
  const box = (strip || node).getBoundingClientRect()
  const onPage = box.bottom > -240 && box.top < window.innerHeight + 240
  if (!onPage) return false
  const frame = node.getBoundingClientRect()
  const left = strip ? strip.getBoundingClientRect().left : 0
  const right = strip ? strip.getBoundingClientRect().right : window.innerWidth
  return frame.right > left - 280 && frame.left < right + 280
}

function check() {
  if (shown.value) return
  if (shouldShow()) {
    shown.value = true
    window.clearInterval(poll)
  }
}

onMounted(() => {
  gallery = el.value?.closest('.gallery')
  check()
  poll = window.setInterval(check, 200)
  window.addEventListener('scroll', check, { passive: true })
  gallery?.addEventListener('scroll', check, { passive: true })
  window.addEventListener('resize', check)
})

onBeforeUnmount(() => {
  window.clearInterval(poll)
  window.removeEventListener('scroll', check)
  gallery?.removeEventListener('scroll', check)
  window.removeEventListener('resize', check)
})
</script>

<template>
  <img
    ref="el"
    :src="shown ? src : undefined"
    :alt="alt"
    :class="{ 'is-waiting': !shown }"
    width="640"
    height="420"
    decoding="async"
  />
</template>
