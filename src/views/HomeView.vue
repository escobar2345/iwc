<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { api } from '../lib/api.js'
import { event, steps, categories } from '../content/event.js'
import LazyPhoto from '../components/LazyPhoto.vue'
import { gallery, photos } from '../content/photos.js'
import { session, onIwc } from '../session.js'
const stats = ref({ entries: 0, votes: 0, writers: 0 })
const featured = ref([])

async function load() {
  const [s, entries] = await Promise.all([api.stats(), api.listPublic()])
  stats.value = s
  featured.value = entries.slice(0, 3)
}

let stop = () => {}
onMounted(() => {
  load()
  stop = onIwc((ev) => {
    if (!ev || ev.type === 'vote' || ev.type === 'entry' || ev.type === 'hydrate') load()
  })
})
onUnmounted(() => stop())
</script>

<template>
  <section class="hero">
    <div class="hero-inner">
      <p class="eyebrow"><span class="gold-rule" aria-hidden="true"></span>{{ event.short }} {{ event.year }} · {{ event.place }}</p>
      <h1>{{ event.tagline }}</h1>
      <p class="dek">IWC27, for students of Nigerian tertiary institutions. The hall behind this page is the last edition, at Rivers State University.</p>
      <div class="cta-row">
        <router-link class="btn btn-gold" to="/register">Register to enter</router-link>
        <router-link class="btn btn-ghost-light" to="/entries">Read and vote</router-link>
      </div>
      <div class="pills">
        <span class="pill" :class="{ off: !session.settings.registrationOpen }">Registration {{ session.settings.registrationOpen ? 'open' : 'closed' }}</span>
        <span class="pill" :class="{ off: !session.settings.votingOpen }">Voting {{ session.settings.votingOpen ? 'open' : 'closed' }}</span>
      </div>
    </div>
  </section>

  <div class="wrap">
    <div class="stats" aria-label="Competition totals">
      <div class="stat"><b>{{ stats.writers }}</b><span>Writers</span></div>
      <div class="stat"><b>{{ stats.entries }}</b><span>Public entries</span></div>
      <div class="stat"><b>{{ stats.votes }}</b><span>Votes</span></div>
    </div>

    <section class="section">
      <h2>Last edition</h2>
      <p class="lead">Rivers State University. The banner in the hall names Opolo among the sponsors. The theme line you can still read says the future, and the present.</p>
      <div class="gallery" tabindex="0" aria-label="Photographs from the last IWC">
        <figure v-for="shot in gallery" :key="shot.src">
          <LazyPhoto :src="shot.src" :alt="shot.alt" />
          <figcaption>{{ shot.caption }}</figcaption>
        </figure>
      </div>
    </section>
  </div>

  <section class="section wrap">
    <div>
      <p class="eyebrow"><span class="gold-rule" aria-hidden="true"></span>How it works</p>
      <h2>Four steps. One piece.</h2>
      <div class="steps" style="margin-top: 1rem">
        <article v-for="step in steps" :key="step.n" class="card step">
          <div class="n">{{ step.n }}</div>
          <h3>{{ step.title }}</h3>
          <p class="muted">{{ step.text }}</p>
        </article>
      </div>
    </div>
  </section>

  <section class="photo-break">
    <img :src="photos.hall.src" :alt="photos.hall.alt" />
    <p>The hall, still in the frame.</p>
  </section>

  <div class="wrap">
    <section class="section split">
      <blockquote class="pull">
        <p>Infinity is not the sky. It is the next line.</p>
        <footer>From a published IWC27 entry</footer>
      </blockquote>
      <div class="mosaic">
        <figure><img :src="photos.host.src" :alt="photos.host.alt" /><figcaption>{{ photos.host.caption }}</figcaption></figure>
        <figure><img :src="photos.mic.src" :alt="photos.mic.alt" /><figcaption>{{ photos.mic.caption }}</figcaption></figure>
        <figure><img :src="photos.panel.src" :alt="photos.panel.alt" /><figcaption>{{ photos.panel.caption }}</figcaption></figure>
      </div>
    </section>

    <section class="section">
      <h2>Four categories</h2>
      <div class="cards four">
        <article v-for="cat in categories" :key="cat.id" class="card">
          <p class="kicker">Category</p>
          <h3>{{ cat.title }}</h3>
          <p class="muted">{{ cat.text }}</p>
        </article>
      </div>
    </section>

    <section class="section split">
      <div>
        <h2>The calendar</h2>
        <dl class="timeline">
          <div v-for="d in event.dates" :key="d.label">
            <dt>{{ d.label }}</dt>
            <dd>{{ d.value }}</dd>
          </div>
        </dl>
      </div>
      <aside class="card">
        <p class="kicker">The result</p>
        <h3 style="margin: 0.4rem 0">Votes are {{ event.weights.vote }}%. Judges are {{ event.weights.judge }}%.</h3>
        <p class="muted">A share link matters. It does not, on its own, decide the winner.</p>
      </aside>
    </section>

    <section class="section">
      <div class="spread">
        <h2>Being read now</h2>
        <router-link to="/entries">All entries</router-link>
      </div>
      <div v-if="featured.length" class="cards" style="margin-top: 0.8rem">
        <article v-for="c in featured" :key="c.id" class="card person">
          <p class="kicker">{{ c.code }}</p>
          <h3>{{ c.title }}</h3>
          <p class="by">{{ c.fullName }} · {{ c.institution }}</p>
          <router-link class="btn btn-primary slim" :to="`/contestants/${c.code}`">Read and vote</router-link>
        </article>
      </div>
      <p v-else class="notice">Entries appear here once the desk publishes them.</p>
    </section>

    <section class="section card" style="padding: 1.3rem">
      <p class="kicker">{{ event.year }}</p>
      <h2>One piece. Your own words.</h2>
      <div class="cta-row">
        <router-link class="btn btn-primary" to="/register">Register</router-link>
        <router-link class="btn btn-ghost" to="/rules">Rules</router-link>
      </div>
    </section>
  </div>
</template>
