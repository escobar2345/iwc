<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import PageBanner from '../components/PageBanner.vue'
import { CATEGORIES, naira } from '../content/edition.js'
import { gallery, photos } from '../content/photos.js'
import { api } from '../lib/api.js'
import { session } from '../session.js'

const route = useRoute()
const news = ref([])
const faqs = ref([])
const partners = ref([])
const cert = ref(null)
const looked = ref(false)
onMounted(async () => {
  news.value = await api.news()
  faqs.value = await api.faqs()
  partners.value = await api.partners()
  if (route.params.code) {
    cert.value = await api.verifyCertificate(route.params.code)
    looked.value = true
  }
})
</script>

<template>
  <template v-if="route.name === 'about'">
    <PageBanner :src="photos.host.src" :alt="photos.host.alt" kicker="About" title="Inter-Tertiary Writing Competition" lede="A national contest for students of tertiary institutions in Nigeria." />
    <div class="wrap narrow legal"><p>{{ session.settings.product }} {{ session.settings.code }} is themed {{ session.settings.theme }}. The competition date is 12 February 2027. Intertertiary Writers Hub will be linked when that platform is ready.</p></div>
  </template>
  <template v-else-if="route.name === 'edition'">
    <PageBanner :src="photos.hall.src" :alt="photos.hall.alt" kicker="IWC27" title="Ink and Infinity" lede="12 February 2027. Registration 3 August – 3 October 2026." />
    <div class="wrap narrow legal">
      <p>Eligibility: {{ session.settings.eligibility }}.</p>
      <p>Registration fee: {{ naira(session.settings.feeNaira) }}.</p>
      <p>Judges {{ Math.round(session.settings.judgeWeight * 100) }}%. Paid public votes {{ Math.round(session.settings.voteWeight * 100) }}%.</p>
      <ul><li v-for="p in session.settings.prizes" :key="p.id">{{ p.label }}<span v-if="p.amount"> — {{ naira(p.amount) }}</span><span v-else> — {{ p.note }}</span></li></ul>
    </div>
  </template>
  <template v-else-if="route.name === 'categories'">
    <PageBanner :src="photos.leaning.src" :alt="photos.leaning.alt" kicker="Categories" title="Four ways to write" />
    <div class="wrap"><article v-for="c in CATEGORIES" :key="c.id" class="card person"><h2>{{ c.name }}</h2><p class="muted">{{ c.summary }}</p><p class="hint">Length limits are not fixed in the organiser’s brief. The desk can set them per edition.</p></article></div>
  </template>
  <template v-else-if="route.name === 'how'">
    <PageBanner :src="photos.hall.src" :alt="photos.hall.alt" kicker="How it works" title="From register to result" />
    <div class="wrap narrow legal"><ol><li>Register and pay {{ naira(session.settings.feeNaira) }}.</li><li>The desk reviews the entry.</li><li>Approved contestants are published when the desk turns publication on.</li><li>Supporters buy votes. Votes count only after payment is verified.</li><li>Judges score on the rubric. The desk calculates 60/40 and publishes.</li><li>Certificates can be checked by their code.</li></ol></div>
  </template>
  <template v-else-if="route.name === 'faq'">
    <PageBanner :src="photos.quiet.src" :alt="photos.quiet.alt" kicker="FAQ" title="Questions" />
    <div class="wrap narrow"><details v-for="f in faqs" :key="f.q" class="faq"><summary>{{ f.q }}</summary><p>{{ f.a }}</p></details></div>
  </template>
  <template v-else-if="route.name === 'news'">
    <PageBanner :src="photos.audience.src" :alt="photos.audience.alt" kicker="News" title="From the desk" />
    <div class="wrap narrow"><article v-for="n in news" :key="n.id" class="card person"><h2>{{ n.title }}</h2><p class="muted">{{ n.body }}</p></article></div>
  </template>
  <template v-else-if="route.name === 'sponsors'">
    <PageBanner :src="photos.host.src" :alt="photos.host.alt" kicker="Partners" title="On the record" />
    <div class="wrap narrow"><article v-for="p in partners" :key="p.name" class="card person"><h2>{{ p.name }}</h2><p class="muted">{{ p.note }}</p></article></div>
  </template>
  <template v-else-if="route.name === 'gallery'">
    <PageBanner :src="photos.panel.src" :alt="photos.panel.alt" kicker="Last edition" title="The hall" lede="Rivers State University." />
    <div class="wrap gallery"><figure v-for="shot in gallery" :key="shot.src"><img :src="shot.src" :alt="shot.alt" loading="lazy" /><figcaption>{{ shot.caption }}</figcaption></figure></div>
  </template>
  <template v-else-if="route.name === 'judges'">
    <PageBanner :src="photos.panel.src" :alt="photos.panel.alt" kicker="Judges" title="The panel" lede="Public profiles appear here only when the desk approves them." />
    <div class="wrap narrow"><p class="notice">No public judge profiles have been approved yet.</p></div>
  </template>
  <template v-else-if="route.name === 'contact'">
    <PageBanner :src="photos.lanyard.src" :alt="photos.lanyard.alt" kicker="Contact" title="Write to the desk" />
    <div class="wrap narrow"><p>The contact address is a placeholder until the organisers set theirs: {{ session.settings.contactEmail }}.</p></div>
  </template>
  <template v-else-if="route.name === 'terms'">
    <PageBanner :src="photos.frontRow.src" :alt="photos.frontRow.alt" kicker="Terms" title="Competition terms" />
    <div class="wrap narrow legal"><p>Entry is for students of tertiary institutions in Nigeria. The fee, dates, and prizes are the IWC27 figures in the edition settings. A lawyer should review this page before launch. The desk can replace this text.</p></div>
  </template>
  <template v-else-if="route.name === 'privacy'">
    <PageBanner :src="photos.quiet.src" :alt="photos.quiet.alt" kicker="Privacy" title="What we keep" />
    <div class="wrap narrow legal"><p>We keep the name, contact, institution, entry, and payment references needed to run the competition. Vote receipts store an email. Card numbers are never stored. This notice should be reviewed under the Nigeria Data Protection Act 2023 before launch.</p></div>
  </template>
  <template v-else-if="route.name === 'verify'">
    <PageBanner :src="photos.audience.src" :alt="photos.audience.alt" kicker="Certificate" title="Check a certificate" />
    <div class="wrap narrow">
      <p v-if="cert" class="notice good">{{ cert.name }} — {{ cert.award }} — {{ cert.edition }} — {{ cert.code }}</p>
      <p v-else-if="looked" class="notice">No valid certificate for that code.</p>
    </div>
  </template>
</template>
