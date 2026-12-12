<script setup>
import { onMounted, ref, watch } from 'vue'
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
const units = ref(5)
const buyerName = ref('')
const buyerEmail = ref('')
const busy = ref(false)
const error = ref('')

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
  busy.value = true
  try {
    const checkout = await api.startCheckout({
      kind: 'voting', contestantId: row.value.id, units: Number(units.value),
      email: buyerEmail.value, name: buyerName.value,
    })
    if (!checkout.demo && checkout.authorizationUrl) {
      window.location.href = checkout.authorizationUrl
      return
    }
    const res = await api.purchaseVotes({
      contestantId: row.value.id, units: Number(units.value),
      buyerName: buyerName.value, buyerEmail: buyerEmail.value, ref: checkout.reference,
    })
    toast(res.duplicate ? 'That payment was already credited.' : 'Demo payment verified. Votes credited.')
    await load()
  } catch (err) { error.value = err.message } finally { busy.value = false }
}
</script>

<template>
  <PageBanner v-if="row" :src="photos.attentive.src" :alt="photos.attentive.alt" :kicker="`${categoryLabel(row.category)} · ${row.code}`" :title="row.title" />
  <div v-if="row" class="wrap read-layout">
    <p class="by">{{ row.fullName }} · {{ row.institution }} · {{ row.state }}</p>
    <div class="prose">{{ row.body }}</div>
    <aside class="card vote-card" style="margin-top: 1rem; padding: 1rem">
      <p class="kicker">Paid votes</p>
      <p v-if="session.settings.showVoteCounts" class="vote-num">{{ row.voteUnits }}</p>
      <p v-else class="hint">The desk has hidden live totals.</p>
      <p v-if="!session.settings.votingOpen" class="notice">Voting is closed.</p>
      <template v-else>
        <label class="field"><span class="label">Your name</span><input v-model="buyerName" /></label>
        <label class="field"><span class="label">Email for the receipt</span><input v-model="buyerEmail" type="email" /></label>
        <label class="field"><span class="label">Number of votes</span><input v-model.number="units" type="number" min="1" max="200" /></label>
        <p class="hint">{{ units }} × {{ naira(session.settings.voteUnitPrice) }} = {{ naira(units * (session.settings.voteUnitPrice || 0)) }}. The unit price is a desk setting. The brief does not fix it.</p>
        <button class="btn btn-primary btn-block" :disabled="busy" @click="pay">{{ busy ? 'Checking…' : api.mode === 'demo' ? 'Pay in demo and credit votes' : 'Pay with Paystack' }}</button>
        <p class="hint">Live votes are credited only after Paystack confirms the payment on the server. A browser success message is not enough.</p>
        <p v-if="error" class="error">{{ error }}</p>
      </template>
    </aside>
  </div>
  <div v-else-if="missing" class="wrap narrow"><h1 class="page-title">No contestant with that link</h1></div>
</template>
