<script setup>
import PageBanner from '../components/PageBanner.vue'
import { photos } from '../content/photos.js'
import { categories, event } from '../content/event.js'
</script>

<template>
  <PageBanner :src="photos.lanyard.src" :alt="photos.lanyard.alt" kicker="Before you enter" title="Rules" lede="Free to enter. One piece. Aged 16 and over." />
  <div class="wrap narrow legal">

    <h2>What you submit</h2>
    <ul>
      <li v-for="cat in categories" :key="cat.id"><strong>{{ cat.title }}.</strong> {{ cat.text }}</li>
      <li>Write in English.</li>
      <li>Name the text you are in conversation with: a proverb, novel, poem, song, scripture, speech, or another work.</li>
      <li>The writing must be yours. You may answer the source. You may not copy it, and you may not submit work someone else wrote for you.</li>
    </ul>

    <h2>Publishing</h2>
    <p>A submission is not public until the desk publishes it. After that, readers see the piece, your pen name, and your state. Email and phone stay private. You can also choose to show your full name.</p>

    <h2>Voting</h2>
    <ul>
      <li>A reader signs in and confirms their email, then may vote once for each entry.</li>
      <li>They may vote for more than one writer. They may not vote for their own entry.</li>
      <li>Temporary email inboxes are refused. More than 8 votes in 10 minutes is slowed down.</li>
      <li>The desk can remove a vote that looks abusive. A removed vote cannot be cast again, and the public count drops straight away.</li>
      <li>The live number on an entry is the count of votes that have not been removed.</li>
    </ul>

    <h2>Results</h2>
    <p>In each category, public votes are {{ event.weights.vote }}% of the result and the judging panel is {{ event.weights.judge }}%. Judges score craft, originality, the conversation with the source, and language, each from 1 to 10. Results appear on this site when the desk publishes them, planned for {{ event.dates[3].value }}.</p>

    <h2>The desk may refuse work that</h2>
    <ul>
      <li>copies another writer,</li>
      <li>attacks a private person, or</li>
      <li>is hateful or harassing.</li>
    </ul>
    <p>A disqualified entry leaves the public list. The writer is told through the dashboard status.</p>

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
