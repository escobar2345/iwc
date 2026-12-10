<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import PageBanner from '../components/PageBanner.vue'
import { photos } from '../content/photos.js'
import { api } from '../lib/api.js'
import { formatWhen } from '../lib/format.js'
import { categoryLabel, statusLabel } from '../lib/text.js'
import { toast } from '../toast.js'

const demo = api.mode === 'demo'

const tab = ref('overview')
const people = ref([])
const entries = ref([])
const votes = ref([])
const settings = reactive({
  registrationOpen: true,
  submissionsOpen: true,
  votingOpen: true,
  resultsPublished: false,
  autoPublish: false,
  voteWeight: 0.4,
  judgeWeight: 0.6,
  maxVotesPer10Min: 8,
  requireConfirmedEmail: true,
})
const voteFilter = ref('flagged')
const voteQuery = ref('')
const personQuery = ref('')
const showAllReaders = ref(false)
const shownVotes = ref(12)
const reason = ref('Same person, several accounts')
const pendingVote = ref(null)
const judgeEmail = ref('')
const board = ref(null)
const busy = ref(false)

const reasons = [
  'Same person, several accounts',
  'Burst or scripted voting',
  'Not a genuine reader',
  'Other',
]

async function load() {
  const [p, e, v, s] = await Promise.all([
    api.adminContestants(),
    api.adminEntries(),
    api.adminVotes(),
    api.getSettings(),
  ])
  people.value = p
  entries.value = e
  votes.value = v
  Object.assign(settings, s)
  board.value = await api.results({ preview: true })
}

onMounted(load)

const suspicious = computed(() => votes.value.filter((v) => !v.removedAt && v.flags.length))
const visibleVotes = computed(() => {
  const q = voteQuery.value.trim().toLowerCase()
  return votes.value.filter((v) => {
    if (voteFilter.value === 'flagged' && (!v.flags.length || v.removedAt)) return false
    if (voteFilter.value === 'removed' && !v.removedAt) return false
    if (!q) return true
    return [v.voterEmail, v.entryTitle, v.publicCode, v.clientHint].join(' ').toLowerCase().includes(q)
  })
})
const visiblePeople = computed(() => {
  const q = personQuery.value.trim().toLowerCase()
  let rows = people.value
  if (!showAllReaders.value) rows = rows.filter((p) => p.role !== 'voter' || !p.email.endsWith('@votes.demo'))
  if (!q) return rows
  return rows.filter((p) => [p.fullName, p.email, p.penName, p.state, p.phone].join(' ').toLowerCase().includes(q))
})

async function act(fn) {
  busy.value = true
  try {
    await fn()
    await load()
  } catch (err) {
    toast(err.message)
  } finally {
    busy.value = false
  }
}

function saveSettings(silent = false) {
  return act(async () => {
    await api.updateSettings({ ...settings })
    if (!silent) toast('Settings saved.')
  })
}

function remove(vote) {
  return act(async () => {
    await api.removeVote(vote.id, reason.value)
    pendingVote.value = null
    toast('Vote removed.')
  })
}

function promote() {
  return act(async () => {
    const email = judgeEmail.value.trim().toLowerCase()
    const person = people.value.find((p) => p.email === email)
    if (!person) throw new Error('No account with that email yet. Ask them to register, then promote them.')
    await api.setRole(person.id, 'judge')
    judgeEmail.value = ''
    toast('They are a judge now.')
  })
}
</script>

<template>
  <PageBanner :src="photos.reader.src" :alt="photos.reader.alt" kicker="Organisers" title="Desk" lede="Open the stages, publish entries, and remove votes that do not belong." />
  <div class="wrap">
    <p v-if="demo" class="notice">Demo data. Removing a vote here changes only this browser, not a live competition.</p>

    <div class="tabbar" role="tablist" style="margin: 0.8rem 0">
      <button type="button" :class="{ on: tab === 'overview' }" @click="tab = 'overview'">Overview</button>
      <button type="button" :class="{ on: tab === 'people' }" @click="tab = 'people'">People</button>
      <button type="button" :class="{ on: tab === 'entries' }" @click="tab = 'entries'">Entries</button>
      <button type="button" :class="{ on: tab === 'votes' }" @click="tab = 'votes'">Votes</button>
      <button type="button" :class="{ on: tab === 'results' }" @click="tab = 'results'">Results</button>
    </div>

    <section v-if="tab === 'overview'">
      <div class="stats quad">
        <div class="stat"><b>{{ people.filter(p => p.role === 'contestant').length }}</b><span>Writers</span></div>
        <div class="stat"><b>{{ entries.filter(e => e.status === 'published').length }}</b><span>Public</span></div>
        <div class="stat"><b>{{ entries.filter(e => e.status === 'submitted').length }}</b><span>In review</span></div>
        <div class="stat"><b>{{ suspicious.length }}</b><span>Flagged votes</span></div>
      </div>
      <div style="height: 0.8rem"></div>
      <button v-for="item in [
        ['registrationOpen', 'Registration', 'Open', 'Closed'],
        ['submissionsOpen', 'Submissions', 'Open', 'Closed'],
        ['votingOpen', 'Voting', 'Open', 'Closed'],
        ['resultsPublished', 'Results page', 'Public', 'Hidden'],
        ['autoPublish', 'Publish on submit', 'On', 'Off'],
      ]" :key="item[0]" class="card toggle" type="button" :aria-pressed="settings[item[0]]" @click="settings[item[0]] = !settings[item[0]]; saveSettings(true)">
        <span>{{ item[1] }}</span>
        <b :class="settings[item[0]] ? 'on' : 'off'">{{ settings[item[0]] ? item[2] : item[3] }}</b>
      </button>
      <p class="hint">“Results page” publishes the ranking. “Publish on submit” skips desk review. Both are off to start.</p>
      <article v-if="suspicious.length" class="card" style="padding: 1rem; margin-top: 0.8rem">
        <p class="kicker">Needs a look</p>
        <p v-for="v in suspicious.slice(0, 3)" :key="v.id" class="hint" style="margin-top: 0.45rem">
          {{ v.entryTitle }} · {{ v.voterEmail }} · {{ v.flags.join(', ') }}
        </p>
        <button class="btn btn-ghost slim" style="margin-top: 0.7rem" type="button" @click="tab = 'votes'">Review votes</button>
      </article>
    </section>

    <section v-else-if="tab === 'people'">
      <label class="field">
        <span class="label">Make a judge</span>
        <span class="hint">They need an account first. Enter the email, then promote.</span>
        <input v-model="judgeEmail" type="email" placeholder="name@email.com" />
      </label>
      <button class="btn btn-primary" type="button" :disabled="busy" @click="promote">Promote to judge</button>
      <label class="check" style="margin-top: 1rem">
        <input v-model="showAllReaders" type="checkbox" />
        <span>Include ordinary reader accounts</span>
      </label>
      <label class="field">
        <span class="label">Find someone</span>
        <input v-model="personQuery" type="search" placeholder="Name or email" />
      </label>
      <article v-for="p in visiblePeople.slice(0, 40)" :key="p.id" class="card person">
        <strong>{{ p.fullName || p.email }}</strong>
        <p class="hint">{{ p.email }}<span v-if="p.penName"> · {{ p.penName }}</span><span v-if="p.state"> · {{ p.state }}</span><span v-if="p.phone"> · {{ p.phone }}</span></p>
        <div class="row-actions">
          <select :value="p.role" aria-label="Role" @change="act(() => api.setRole(p.id, $event.target.value))">
            <option value="voter">Reader</option>
            <option value="contestant">Contestant</option>
            <option value="judge">Judge</option>
            <option value="admin">Admin</option>
          </select>
          <button class="btn btn-ghost slim" type="button" @click="act(() => api.setBanned(p.id, !p.banned))">{{ p.banned ? 'Restore voting' : 'Suspend voting' }}</button>
        </div>
      </article>
    </section>

    <section v-else-if="tab === 'entries'">
      <article v-for="e in entries" :key="e.id" class="card person">
        <div class="spread">
          <span class="kicker">{{ categoryLabel(e.category) }} · {{ e.publicCode }}</span>
          <span class="mono">{{ e.voteCount }} votes</span>
        </div>
        <h3>{{ e.title || 'Untitled' }}</h3>
        <p class="hint">{{ e.authorPenName }} · {{ statusLabel(e.status) }}</p>
        <div class="row-actions">
          <button v-if="e.status !== 'published'" class="btn btn-primary slim" type="button" @click="act(() => api.setEntryStatus(e.id, 'published'))">Publish</button>
          <button v-if="e.status === 'published'" class="btn btn-ghost slim" type="button" @click="act(() => api.setEntryStatus(e.id, 'hidden'))">Hide</button>
          <button class="btn btn-ghost slim" type="button" @click="act(() => api.setEntryStatus(e.id, 'submitted'))">Return to review</button>
          <button class="btn btn-ghost slim" type="button" @click="act(() => api.setEntryStatus(e.id, 'disqualified'))">Disqualify</button>
          <router-link class="btn btn-ghost slim" :to="`/e/${e.publicCode}`">Open</router-link>
        </div>
      </article>
    </section>

    <section v-else-if="tab === 'votes'">
      <p class="lead">A vote is flagged when the account was created less than 10 minutes before the vote, when one account casts 4 or more votes inside 2 minutes, or when one browser id is shared by 3 or more accounts. Flags are clues. You decide what to remove.</p>
      <div class="tabs" style="margin: 0.7rem 0">
        <button type="button" :class="{ on: voteFilter === 'flagged' }" @click="voteFilter = 'flagged'">Flagged</button>
        <button type="button" :class="{ on: voteFilter === 'all' }" @click="voteFilter = 'all'">All</button>
        <button type="button" :class="{ on: voteFilter === 'removed' }" @click="voteFilter = 'removed'">Removed</button>
      </div>
      <input v-model="voteQuery" type="search" placeholder="Email, entry, or device" aria-label="Search votes" />
      <article v-for="v in visibleVotes.slice(0, shownVotes)" :key="v.id" class="card vote-row">
        <strong>{{ v.entryTitle }}</strong>
        <p class="hint">{{ v.voterName }} · {{ v.voterEmail }}</p>
        <p class="hint">{{ formatWhen(v.createdAt) }} · device {{ v.clientHint || '—' }} · IP {{ v.ipBound ? 'recorded' : 'not bound' }}</p>
        <div v-if="v.flags.length" class="flags"><span v-for="f in v.flags" :key="f" class="flag">{{ f }}</span></div>
        <p v-if="v.removedAt" class="hint">Removed {{ formatWhen(v.removedAt) }} — {{ v.removalReason }}</p>
        <template v-else>
          <label class="field" v-if="pendingVote === v.id">
            <span class="label">Reason</span>
            <select v-model="reason">
              <option v-for="r in reasons" :key="r">{{ r }}</option>
            </select>
          </label>
          <button v-if="pendingVote !== v.id" class="btn btn-wine slim" type="button" @click="pendingVote = v.id">Remove vote</button>
          <button v-else class="btn btn-wine slim" type="button" :disabled="busy" @click="remove(v)">Confirm removal</button>
        </template>
      </article>
      <button v-if="shownVotes < visibleVotes.length" class="btn btn-ghost" type="button" @click="shownVotes += 12">Show more</button>
      <p v-if="!visibleVotes.length" class="notice">Nothing in this filter.</p>
    </section>

    <section v-else>
      <p class="lead">Combined score = votes (scaled to the leader in that category) × {{ Math.round(settings.voteWeight * 100) }}% + judge average × {{ Math.round(settings.judgeWeight * 100) }}%. Entries still waiting on a judge are listed, but they have no combined score yet.</p>
      <div class="split" style="margin: 0.8rem 0">
        <label class="field">
          <span class="label">Vote share</span>
          <span class="hint">0.40 means 40%.</span>
          <input v-model.number="settings.voteWeight" type="number" min="0" max="1" step="0.05" @change="settings.judgeWeight = Math.round((1 - settings.voteWeight) * 100) / 100" />
        </label>
        <label class="field">
          <span class="label">Judge share</span>
          <span class="hint">The two shares must add up to 1.</span>
          <input v-model.number="settings.judgeWeight" type="number" min="0" max="1" step="0.05" @change="settings.voteWeight = Math.round((1 - settings.judgeWeight) * 100) / 100" />
        </label>
      </div>
      <label class="field">Max votes per 10 minutes
        <input v-model.number="settings.maxVotesPer10Min" type="number" min="1" max="100" />
      </label>
      <button class="btn btn-primary" type="button" :disabled="busy" @click="saveSettings">Save weights</button>
      <div v-for="block in [['Poetry', board?.poetry], ['Short story', board?.story]]" :key="block[0]" style="margin-top: 1.2rem">
        <h2>{{ block[0] }}</h2>
        <article v-for="(row, i) in block[1] || []" :key="row.id" class="card person">
          <div class="spread">
            <strong>{{ i + 1 }}. {{ row.title }}</strong>
            <span class="mono">{{ row.combined == null ? '—' : row.combined.toFixed(1) }}</span>
          </div>
          <p class="hint">{{ row.authorPenName }} · {{ row.voteCount }} votes · {{ row.judgeCount ? `judges ${row.judgeAvg.toFixed(1)}/10` : 'awaiting judges' }}</p>
        </article>
      </div>
      <p class="hint">This preview is visible to admins before the results page is opened. Readers see it only after you turn “Results page” on.</p>
    </section>
    <figure class="edition-close">
      <img :src="photos.panel.src" :alt="photos.panel.alt" loading="lazy" />
      <figcaption>Last edition · {{ photos.panel.caption }}</figcaption>
    </figure>
  </div>
</template>
