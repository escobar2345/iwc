<script setup>
import PageBanner from '../components/PageBanner.vue'
import { photos } from '../content/photos.js'
import { categories, event } from '../content/event.js'
</script>

<template>
  <PageBanner :src="photos.lanyard.src" :alt="photos.lanyard.alt" kicker="Before you enter" title="Rules" lede="Students of Nigerian tertiary institutions. Fee ₦3,000." />
  <div class="wrap narrow legal">

    <h2>Who may enter</h2>
    <p>Students of tertiary institutions in Nigeria. One entry in one category: Poetry, Essay, Short Story Fiction, or Short Story Non-fiction.</p>
    <h2>What you submit</h2>
    <ul>
      <li v-for="cat in categories" :key="cat.id"><strong>{{ cat.title }}.</strong> {{ cat.text }}</li>
      <li>The writing must be yours.</li>
    </ul>
    <h2>Payment</h2>
    <p>The registration fee is {{ event.fee }}. A registration counts only after the payment is verified. Votes are a separate payment. The desk sets the price of one vote.</p>
    <h2>Results</h2>
    <p>Judges are {{ event.weights.judge }}% of the result. Paid public votes are {{ event.weights.vote }}%. The desk confirms how votes are scaled before the table is published. Competition date: {{ event.competitionDate }}.</p>

    <h2>The desk may refuse work that</h2>
    <ul>
      <li>copies another writer,</li>
      <li>attacks a private person, or</li>
      <li>is hateful or harassing.</li>
    </ul>
    <p>A disqualified entry leaves the public list. The writer is told through the dashboard status.</p>

    <section class="photo-break">
      <img :src="photos.hall.src" :alt="photos.hall.alt" />
      <p>The same hall the rules were written for.</p>
    </section>
    <div class="cta-row">
      <router-link class="btn btn-primary" to="/register">Register</router-link>
      <router-link class="btn btn-ghost" to="/consent">Consent notice</router-link>
    </div>
    <figure class="edition-close">
      <img :src="photos.frontRow.src" :alt="photos.frontRow.alt" loading="lazy" />
      <figcaption>Last edition · {{ photos.frontRow.caption }}</figcaption>
    </figure>
  </div>
</template>
