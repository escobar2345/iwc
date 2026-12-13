<script setup>
import { computed, onMounted, ref } from 'vue'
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

const contestant = computed(() => data.value?.contestant || null)
const link = computed(() => contestant.value ? `${location.origin}/contestants/${contestant.value.code}` : '')
const status = computed(() => contestant.value?.status || '')
const statusClass = computed(() => {
  if (status.value === 'published') return 'published'
  if (status.value === 'payment_pending') return 'pending'
  return 'review'
})
const statusLabel = computed(() => status.value.replaceAll('_', ' '))

async function pay() {
  busy.value = true
  try {
    const checkout = await api.startCheckout({ kind: 'registration', email: data.value.profile.email })
    if (!checkout.demo && checkout.authorizationUrl) {
      window.location.href = checkout.authorizationUrl
      return
    }
    await api.confirmRegistrationPayment()
    toast('Demo payment verified. Your entry is submitted for review.')
    await load()
  } catch (err) { toast(err.message) } finally { busy.value = false }
}

async function copyLink() {
  try {
    await navigator.clipboard.writeText(link.value)
    toast('Share link copied.')
  } catch {
    toast(link.value)
  }
}

const whatsApp = computed(() => {
  const text = `Read ${contestant.value?.title || 'this entry'} in IWC27 and vote: ${link.value}`
  return `https://wa.me/?text=${encodeURIComponent(text)}`
})
</script>

<template>
  <PageBanner :src="photos.lanyard.src" :alt="photos.lanyard.alt" kicker="Contestant" :title="session.user?.fullName || 'Dashboard'" :lede="data ? `${data.profile.email} · ${data.profile.institution || data.profile.role}` : ''" />
  <div class="wrap" v-if="data">
    <div v-if="contestant" class="dash">
      <article class="card vote-hero">
        <p class="kicker">Paid votes</p>
        <b>{{ contestant.public ? contestant.voteUnits : '—' }}</b>
        <p class="hint">{{ contestant.public ? 'Supporters who have paid.' : 'The count appears when the desk publishes you.' }}</p>
        <p style="margin-top: 0.8rem"><span class="badge" :class="statusClass">{{ statusLabel }}</span></p>
      </article>

      <article class="card">
        <p class="kicker">{{ contestant.code }} · {{ categoryLabel(contestant.category) }}</p>
        <h2>{{ contestant.title }}</h2>
        <p class="muted" style="margin-top: 0.35rem">{{ data.profile.institution }}<span v-if="data.profile.state"> · {{ data.profile.state }}</span></p>
        <div class="cta-row">
          <router-link v-if="contestant.public" class="btn btn-primary" :to="`/contestants/${contestant.code}`">View entry</router-link>
          <router-link class="btn btn-ghost" to="/submit">Edit or submit</router-link>
          <button v-if="status === 'payment_pending'" class="btn btn-gold" type="button" :disabled="busy" @click="pay">{{ api.mode === 'demo' ? `Pay ${naira(data.edition.feeNaira)} in demo` : `Pay ${naira(data.edition.feeNaira)}` }}</button>
        </div>
        <p v-if="status === 'payment_pending'" class="hint">Demo mode records a verified payment in this browser. Live payments go through Paystack and are credited only after the server webhook.</p>
      </article>

      <article v-if="contestant.public" class="card span">
        <p class="kicker">Share</p>
        <p class="share-code">{{ contestant.code }}</p>
        <div class="share-scroll" tabindex="0">{{ link }}</div>
        <div class="cta-row">
          <button class="btn btn-primary" type="button" @click="copyLink">Copy link</button>
          <a class="btn btn-ghost" :href="whatsApp" target="_blank" rel="noopener">Share on WhatsApp</a>
        </div>
      </article>
    </div>

    <section v-else class="card" style="margin-top: 1rem">
      <p class="kicker">No entry yet</p>
      <h2>Register to take a place</h2>
      <p class="muted">The piece, the fee, and your contestant record start on the registration form.</p>
      <div class="cta-row">
        <router-link class="btn btn-primary" to="/register">Register</router-link>
      </div>
    </section>

    <section v-if="data.payments.length" class="section">
      <h2>Payments</h2>
      <div class="cards">
        <article v-for="p in data.payments" :key="p.id" class="card person">
          <p class="kicker">{{ p.kind }}</p>
          <h3>{{ naira(p.amount) }}</h3>
          <p class="hint">{{ p.ref }}</p>
          <p class="hint">{{ p.status }} · {{ p.provider }}</p>
        </article>
      </div>
    </section>

    <section v-if="data.certificates.length" class="section">
      <h2>Certificates</h2>
      <article v-for="c in data.certificates" :key="c.code" class="card person">
        <p class="kicker">Certificate</p>
        <h3>{{ c.award }}</h3>
        <router-link class="btn btn-ghost slim" :to="`/certificate/verify/${c.code}`">{{ c.code }}</router-link>
      </article>
    </section>
  </div>
</template>
