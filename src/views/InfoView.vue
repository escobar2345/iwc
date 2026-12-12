<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import LazyPhoto from '../components/LazyPhoto.vue'
import PageBanner from '../components/PageBanner.vue'
import { CATEGORIES, naira } from '../content/edition.js'
import { gallery, photos } from '../content/photos.js'
import { api } from '../lib/api.js'
import { session } from '../session.js'
import { toast } from '../toast.js'

const contact = ref({ name: '', email: '', message: '' })
function sendNote() {
  toast(`This preview cannot deliver mail. The desk address is still a placeholder: ${session.settings.contactEmail}`)
  contact.value = { name: '', email: '', message: '' }
}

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
    <div class="wrap split">
      <div class="legal-block">
        <article class="card"><h2>{{ session.settings.theme }}</h2><p class="muted">{{ session.settings.product }} {{ session.settings.code }}. The competition date is 12 February 2027. Intertertiary Writers Hub will be linked when that platform is ready.</p></article>
        <article class="card"><h2>Who it is for</h2><p class="muted">{{ session.settings.eligibility }}.</p></article>
      </div>
      <div>
        <blockquote class="pull"><p>A national contest, held in a hall you can still see.</p><footer>Last edition · Rivers State University</footer></blockquote>
        <div class="mosaic">
          <figure><img :src="photos.hall.src" :alt="photos.hall.alt" /><figcaption>{{ photos.hall.caption }}</figcaption></figure>
          <figure><img :src="photos.mic.src" :alt="photos.mic.alt" /><figcaption>{{ photos.mic.caption }}</figcaption></figure>
          <figure><img :src="photos.reader.src" :alt="photos.reader.alt" /><figcaption>{{ photos.reader.caption }}</figcaption></figure>
        </div>
      </div>
    </div>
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
    <PageBanner :src="photos.audience.src" :alt="photos.audience.alt" kicker="News" title="From the desk" lede="Announcements the desk has published." />
    <div class="wrap split">
      <article v-for="n in news" :key="n.id" class="card">
        <p class="kicker">Desk note</p>
        <h2>{{ n.title }}</h2>
        <p class="muted" style="margin-top: 0.6rem">{{ n.body }}</p>
      </article>
      <aside>
        <blockquote class="pull">
          <p>The hall keeps the last edition in the photographs. The desk keeps this edition in the announcements.</p>
          <footer>IWC27</footer>
        </blockquote>
        <div class="mosaic" aria-hidden="true">
          <figure><img :src="photos.audience.src" alt="" /><figcaption>{{ photos.audience.caption }}</figcaption></figure>
          <figure><img :src="photos.mic.src" alt="" /><figcaption>{{ photos.mic.caption }}</figcaption></figure>
          <figure><img :src="photos.hall.src" alt="" /><figcaption>{{ photos.hall.caption }}</figcaption></figure>
        </div>
      </aside>
    </div>
  </template>
  <template v-else-if="route.name === 'sponsors'">
    <PageBanner :src="photos.host.src" :alt="photos.host.alt" kicker="Partners" title="On the record" lede="Only names that can be read on last year's banner, or that the desk adds." />
    <div class="wrap">
      <div class="cards">
        <article v-for="p in partners" :key="p.name" class="card">
          <p class="kicker">Named at the last edition</p>
          <h2>{{ p.name }}</h2>
          <p class="muted">{{ p.note }}</p>
        </article>
      </div>
      <p v-if="!partners.length" class="notice">The desk has not published a partner list for IWC27.</p>
      <div class="mosaic" style="margin-top: 1.2rem">
        <figure><img :src="photos.host.src" :alt="photos.host.alt" /><figcaption>The banner</figcaption></figure>
        <figure><img :src="photos.panel.src" :alt="photos.panel.alt" /><figcaption>{{ photos.panel.caption }}</figcaption></figure>
        <figure><img :src="photos.reader.src" :alt="photos.reader.alt" /><figcaption>{{ photos.reader.caption }}</figcaption></figure>
      </div>
    </div>
  </template>
  <template v-else-if="route.name === 'gallery'">
    <PageBanner :src="photos.panel.src" :alt="photos.panel.alt" kicker="Last edition" title="The hall" lede="Rivers State University." />
    <div class="wrap gallery"><figure v-for="shot in gallery" :key="shot.src"><LazyPhoto :src="shot.src" :alt="shot.alt" /><figcaption>{{ shot.caption }}</figcaption></figure></div>
  </template>
  <template v-else-if="route.name === 'judges'">
    <PageBanner :src="photos.panel.src" :alt="photos.panel.alt" kicker="Judges" title="The panel" lede="Public profiles appear here only when the desk approves them." />
    <div class="wrap">
      <div class="cards three">
        <article v-for="(seat, i) in ['Chair', 'Panel', 'Panel']" :key="i" class="card seat">
          <div class="avatar" aria-hidden="true">—</div>
          <div>
            <p class="kicker">{{ seat }}</p>
            <h2>Awaiting the desk</h2>
            <p class="hint">No public name, portrait, or citation until the desk approves a profile.</p>
          </div>
        </article>
      </div>
      <p class="notice">These seats are empty on purpose. They are not a list of this year's judges.</p>
    </div>
  </template>
  <template v-else-if="route.name === 'contact'">
    <PageBanner :src="photos.lanyard.src" :alt="photos.lanyard.alt" kicker="Contact" title="Write to the desk" lede="The address below is a placeholder until the organisers set theirs." />
    <div class="wrap contact-grid">
      <div class="cards">
        <article class="card">
          <p class="kicker">Email</p>
          <h2>{{ session.settings.contactEmail }}</h2>
          <p class="hint">Change this in the edition settings before launch.</p>
        </article>
        <article class="card">
          <p class="kicker">The desk answers</p>
          <ul>
            <li>Registration and payment questions</li>
            <li>A published entry that should come down</li>
            <li>A certificate check</li>
          </ul>
        </article>
      </div>
      <form @submit.prevent="sendNote">
        <p class="kicker">Message</p>
        <label class="field"><span class="label">Name</span><input v-model="contact.name" required /></label>
        <label class="field"><span class="label">Email</span><input v-model="contact.email" type="email" required /></label>
        <label class="field"><span class="label">Message</span><textarea v-model="contact.message" required /></label>
        <button class="btn btn-primary" type="submit">Send</button>
        <p class="hint">This preview cannot deliver mail. Sending shows the placeholder address so you can write directly.</p>
      </form>
    </div>
  </template>
  <template v-else-if="route.name === 'terms'">
    <PageBanner :src="photos.frontRow.src" :alt="photos.frontRow.alt" kicker="Terms" title="Competition terms" lede="The figures below are the IWC27 edition settings. A lawyer should review this page before launch." />
    <div class="wrap narrow legal-block">
      <article class="card"><h2>Who may enter</h2><p class="muted">Students of tertiary institutions in Nigeria. One entry, in one category.</p></article>
      <article class="card"><h2>Fee and dates</h2><p class="muted">The registration fee, the registration window, and the competition date are the edition settings. A registration counts after payment is verified.</p></article>
      <article class="card"><h2>How a result is made</h2><p class="muted">Judges are 60%. Paid public votes are 40%. The desk confirms the vote formula before the table is published.</p></article>
      <article class="card"><h2>The desk can replace this text</h2><p class="muted">Nothing on this page is a final legal instrument. The organisers should have it read before the public launch.</p></article>
    </div>
  </template>
  <template v-else-if="route.name === 'privacy'">
    <PageBanner :src="photos.quiet.src" :alt="photos.quiet.alt" kicker="Privacy" title="What we keep" lede="This notice should be reviewed under the Nigeria Data Protection Act 2023 before launch." />
    <div class="wrap narrow legal-block">
      <article class="card"><h2>The record</h2><p class="muted">Name, contact, institution, the entry, and payment references needed to run the competition.</p></article>
      <article class="card"><h2>What a reader sees</h2><p class="muted">A published piece, the pen name or the name you chose to show, and the live vote count when the desk leaves totals on. Email and phone stay off the public page.</p></article>
      <article class="card"><h2>Payments</h2><p class="muted">Vote receipts store an email. Card numbers are never stored on this site. A live payment is confirmed by the payment provider, then credited once.</p></article>
      <article class="card"><h2>How long</h2><p class="muted">The competition archive can keep a published piece. You can ask the desk to remove a phone number or email after results.</p></article>
    </div>
  </template>
  <template v-else-if="route.name === 'verify'">
    <PageBanner :src="photos.audience.src" :alt="photos.audience.alt" kicker="Certificate" title="Check a certificate" />
    <div class="wrap narrow">
      <p v-if="cert" class="notice good">{{ cert.name }} — {{ cert.award }} — {{ cert.edition }} — {{ cert.code }}</p>
      <p v-else-if="looked" class="notice">No valid certificate for that code.</p>
    </div>
  </template>
</template>
