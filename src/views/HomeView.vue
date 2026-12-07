<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { api } from '../lib/api.js'
import { event, faqs, steps, categories } from '../content/event.js'
import { session, onIwc } from '../session.js'
import EntryCard from '../components/EntryCard.vue'

const stats = ref({ entries: 0, votes: 0, writers: 0 })
const featured = ref([])

async function load() {
  const [s, entries] = await Promise.all([api.stats(), api.listPublished()])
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
      <p class="eyebrow">{{ event.short }} {{ event.year }} · {{ event.place }} · {{ event.theme }}</p>
      <h1>{{ event.tagline }}</h1>
      <p class="dek">{{ event.dek }}</p>
      <div class="cta-row">
        <router-link class="btn btn-gold" to="/register">Register to enter</router-link>
        <router-link class="btn btn-ghost-light" to="/entries">Read and vote</router-link>
      </div>
      <div class="pills">
        <span class="pill" :class="{ off: !session.settings.registrationOpen }">Registration {{ session.settings.registrationOpen ? 'open' : 'closed' }}</span>
        <span class="pill" :class="{ off: !session.settings.submissionsOpen }">Submissions {{ session.settings.submissionsOpen ? 'open' : 'closed' }}</span>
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
      <h2>How it works</h2>
      <div class="steps">
        <article v-for="step in steps" :key="step.n" class="card step">
          <div class="n">{{ step.n }}</div>
          <h3>{{ step.title }}</h3>
          <p class="muted">{{ step.text }}</p>
        </article>
      </div>
    </section>

    <section class="section">
      <h2>Two categories</h2>
      <div class="cards two">
        <article v-for="cat in categories" :key="cat.id" class="card">
          <p class="kicker">{{ cat.id === 'poem' ? 'Verse' : 'Prose' }}</p>
          <h3>{{ cat.title }}</h3>
          <p class="muted">{{ cat.text }}</p>
        </article>
      </div>
    </section>

    <section class="section split">
      <div>
        <h2>The month</h2>
        <p class="lead">These are the planned dates. The desk can open or close a stage earlier from the admin page. The pills at the top are the live status.</p>
        <dl class="timeline">
          <div v-for="d in event.dates" :key="d.label">
            <dt>{{ d.label }}</dt>
            <dd>{{ d.value }}</dd>
          </div>
        </dl>
      </div>
      <aside class="card">
        <p class="kicker">How a winner is chosen</p>
        <h3 style="margin: 0.4rem 0">Votes are not the whole result</h3>
        <p class="muted">Public votes count for {{ event.weights.vote }}%. The judging panel counts for {{ event.weights.judge }}%. Judges score craft, originality, the conversation with the source text, and language. A share campaign matters. It does not, by itself, decide the prize.</p>
      </aside>
    </section>

    <section class="section">
      <div class="spread">
        <h2>Being read now</h2>
        <router-link to="/entries">All entries</router-link>
      </div>
      <div v-if="featured.length" class="cards three" style="margin-top: 0.8rem">
        <EntryCard v-for="entry in featured" :key="entry.id" :entry="entry" />
      </div>
      <p v-else class="notice">Entries appear here once the desk publishes them.</p>
    </section>

    <section class="section">
      <h2>Questions</h2>
      <div>
        <details v-for="item in faqs" :key="item.q" class="faq">
          <summary>{{ item.q }}</summary>
          <p>{{ item.a }}</p>
        </details>
      </div>
    </section>

    <section class="section card" style="padding: 1.3rem">
      <p class="kicker">December {{ event.year }}</p>
      <h2>Bring one piece that answers another.</h2>
      <p class="muted" style="margin: 0.5rem 0 0">One entry. Your own words. A text you are willing to name.</p>
      <div class="cta-row">
        <router-link class="btn btn-primary" to="/register">Register</router-link>
        <router-link class="btn btn-ghost" to="/rules">Read the rules</router-link>
      </div>
    </section>
  </div>
</template>
