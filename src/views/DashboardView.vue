<script setup>
import { onMounted, ref } from 'vue'
import PageBanner from '../components/PageBanner.vue'
import { naira } from '../content/edition.js'
import { photos } from '../content/photos.js'
import { api } from '../lib/api.js'
import { categoryLabel } from '../lib/text.js'
import { session } from '../session.js'
import { toast } from '../toast.js'

const data = ref(null)
const busy = ref(false)
async function load() { data.value = await api.dashboard() }
onMounted(load)

async function pay() {
  busy.value = true
  try {
    await api.confirmRegistrationPayment()
    toast('Demo payment verified. Your entry is submitted for review.')
    await load()
  } catch (err) { toast(err.message) } finally { busy.value = false }
}
const link = () => data.value?.contestant ? `${location.origin}/contestants/${data.value.contestant.code}` : ''
</script>

<template>
  <PageBanner :src="photos.frontRow.src" :alt="photos.frontRow.alt" kicker="Contestant" :title="session.user?.fullName || 'Dashboard'" />
  <div class="wrap narrow" v-if="data">
    <p class="muted">{{ data.profile.email }} · {{ data.profile.institution || data.profile.role }}</p>
    <section v-if="data.contestant" class="card" style="padding: 1rem; margin-top: 1rem">
      <p class="kicker">{{ data.contestant.code }} · {{ categoryLabel(data.contestant.category) }}</p>
      <h2>{{ data.contestant.title }}</h2>
      <p class="muted">Status: {{ data.contestant.status.replaceAll('_', ' ') }}</p>
      <p v-if="data.contestant.public" class="hint">{{ data.contestant.voteUnits }} paid votes</p>
      <button v-if="data.contestant.status === 'payment_pending'" class="btn btn-primary" style="margin-top: 0.8rem" :disabled="busy" @click="pay">Pay {{ naira(data.edition.feeNaira) }} in demo</button>
      <p v-if="data.contestant.status === 'payment_pending'" class="hint">Demo mode records a verified payment in this browser. Live payments go through Paystack and are credited only after the server webhook.</p>
      <p v-if="data.contestant.public" class="hint">Share link: {{ link() }}</p>
    </section>
    <section v-if="data.payments.length" class="section">
      <h2>Payments</h2>
      <article v-for="p in data.payments" :key="p.id" class="card person">
        <strong>{{ p.ref }}</strong>
        <p class="hint">{{ p.kind }} · {{ naira(p.amount) }} · {{ p.status }} · {{ p.provider }}</p>
      </article>
    </section>
    <section v-if="data.certificates.length" class="section">
      <h2>Certificates</h2>
      <article v-for="c in data.certificates" :key="c.code" class="card person">
        <p class="kicker">Certificate</p>
        <h3>{{ c.award }}</h3>
        <router-link :to="`/certificate/verify/${c.code}`">{{ c.code }}</router-link>
      </article>
    </section>
  </div>
</template>
