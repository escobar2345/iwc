<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import PageBanner from '../components/PageBanner.vue'
import { naira } from '../content/edition.js'
import { photos } from '../content/photos.js'
import { api } from '../lib/api.js'
import { categoryLabel } from '../lib/text.js'
import { onIwc, session } from '../session.js'
import { toast } from '../toast.js'

const route = useRoute()
const row = ref(null)
const missing = ref(false)
const preset = ref(1)
const custom = ref(4)
const email = ref('')
const busy = ref(false)
const error = ref('')

const units = computed(() => preset.value === 'custom' ? Math.floor(Number(custom.value) || 0) : Number(preset.value))
const price = computed(() => Number(session.settings.voteUnitPrice) || 0)
const total = computed(() => units.value * price.value)

async function load() {
  const found = await api.getByCode(route.params.code)
  row.value = found
  missing.value = !found
}
onMounted(load)
watch(() => route.params.code, load)
onIwc((ev) => { if (!ev || ev.type === 'vote' || ev.type === 'hydrate') load() })

async function pay() {
  error.value = ''
  if (!Number.isInteger(units.value) || units.value < 1) {
    error.value = 'Choose at least 1 vote.'
    return
  }
  busy.value = true
  try {
    const checkout = await api.startCheckout({
      kind: 'voting',
      contestantId: row.value.id,
      units: units.value,
      email: email.value,
      name: 'Supporter',
    })
    if (!checkout.demo && checkout.authorizationUrl) {
      window.location.href = checkout.authorizationUrl
      return
    }
    const res = await api.purchaseVotes({
      contestantId: row.value.id,
      units: units.value,
      buyerName: 'Supporter',
      buyerEmail: email.value,
      ref: checkout.reference,
    })
    toast(res.duplicate ? 'That payment was already credited.' : `${units.value} votes credited.`)
    await load()
  } catch (err) {
    error.value = err.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <PageBanner v-if="row" :src="photos.mic.src" :alt="photos.mic.alt" kicker="Vote" :title="row.fullName" :lede="`${row.institution} · ${categoryLabel(row.category)}`" />
  <div v-if="row" class="wrap narrow">
    <article class="card">
      <img class="vote-portrait" :src="photos.mic.src" :alt="photos.mic.alt" />
      <p class="kicker">{{ row.code }}</p>
      <h2>{{ row.title }}</h2>
      <p class="muted">{{ row.fullName }} · {{ row.institution }}</p>
      <p class="hint">{{ categoryLabel(row.category) }}</p>
      <p v-if="session.settings.showVoteCounts" class="vote-num">{{ row.voteUnits }}</p>
    </article>
    <form class="card" style="margin-top: 1rem" @submit.prevent="pay">
      <p class="kicker">How many votes</p>
      <div class="vote-picks">
        <button v-for="n in [1, 2, 5]" :key="n" type="button" :class="{ on: preset === n }" @click="preset = n">{{ n }}</button>
        <button type="button" :class="{ on: preset === 'custom' }" @click="preset = 'custom'">Custom</button>
      </div>
      <label v-if="preset === 'custom'" class="field">
        <span class="label">Number of votes</span>
        <input v-model.number="custom" type="number" min="1" max="200" required />
      </label>
      <p class="total-line"><span>{{ units }} × {{ naira(price) }}</span><strong>{{ naira(total) }}</strong></p>
      <label class="field"><span class="label">Email for the receipt</span><input v-model="email" type="email" required /></label>
      <p v-if="!session.settings.votingOpen" class="notice">Voting is closed.</p>
      <button v-else class="btn btn-primary btn-block" :disabled="busy">{{ busy ? 'Checking…' : api.mode === 'demo' ? 'Pay in demo' : 'Pay with Paystack' }}</button>
      <p v-if="error" class="error">{{ error }}</p>
      <p class="hint">You can support this writer more than once. The desk price is charged again each time. A repeated payment reference is not counted twice.</p>
    </form>
  </div>
  <div v-else-if="missing" class="wrap narrow"><h1 class="page-title">No contestant with that link</h1></div>
</template>
