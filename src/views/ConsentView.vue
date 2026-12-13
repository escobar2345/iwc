<script setup>
import PageBanner from '../components/PageBanner.vue'
import { photos } from '../content/photos.js'
import { event } from '../content/event.js'
import { session } from '../session.js'
</script>

<template>
  <PageBanner :src="photos.quiet.src" :alt="photos.quiet.alt" kicker="Plain language" title="Consent" lede="What you agree to when you register, and what readers never see." />
  <div class="wrap narrow legal">

    <h2>Who holds the information</h2>
    <p>The organisers of the {{ event.name }} {{ event.year }}, based in {{ event.place }}. Questions: <a :href="`mailto:${session.settings.contactEmail || event.contactEmail}`">{{ session.settings.contactEmail || event.contactEmail }}</a>.</p>

    <h2>What we ask for</h2>
    <ul>
      <li>Contestants: full name, pen name, email, phone, state, age, an optional bio, and the entry.</li>
      <li>If you are under 18: a parent or guardian’s name and their consent.</li>
      <li>Readers: name, email, and the votes they cast.</li>
      <li>A device id stored in the browser, and, when the server vote function is on, a salted hash of the network address. We do not store the raw address. This is how the desk spots one phone voting through many accounts.</li>
    </ul>

    <h2>What the public sees</h2>
    <p>Once an entry is published: the writing, the pen name, the state, and the live vote count. Your email and phone are not published. Your full name is published only if you tick that box.</p>

    <h2>Why</h2>
    <p>To run the competition, show the work, count votes fairly, let judges score, publish results, and remove votes that break the rules.</p>

    <h2>How long</h2>
    <p>We keep the competition record, including published writing, as an archive of the event. You can ask us to remove personal details such as your phone and email after results. A published piece may remain as part of that record unless we agree to take it down.</p>

    <h2>Under 18</h2>
    <p>Writers aged 16 or 17 need a parent or guardian to consent before the account is created. We do not take entries from anyone under 16.</p>

    <div class="cta-row">
      <router-link class="btn btn-primary" to="/register">Back to registration</router-link>
    </div>
    <figure class="edition-close">
      <img :src="photos.audience.src" :alt="photos.audience.alt" loading="lazy" />
      <figcaption>Last edition · {{ photos.audience.caption }}</figcaption>
    </figure>
  </div>
</template>
