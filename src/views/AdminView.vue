<script setup>
import { onMounted, ref } from 'vue'
import PageBanner from '../components/PageBanner.vue'
import { naira } from '../content/edition.js'
import { photos } from '../content/photos.js'
import { api } from '../lib/api.js'
import { categoryLabel } from '../lib/text.js'
import { toast } from '../toast.js'

const tab = ref('overview')
const people = ref([])
const payments = ref([])
const edition = ref(null)
const rubric = ref([])
const board = ref(null)
const audit = ref([])
const messages = ref([])
const demo = api.mode === 'demo'

async function load() {
  edition.value = await api.edition()
  people.value = await api.adminPeople()
  payments.value = await api.adminPayments()
  rubric.value = await api.rubric()
  board.value = await api.results({ preview: true })
  audit.value = await api.auditLog()
  messages.value = await api.listMessages()
}
async function act(fn) {
  try { await fn(); await load() } catch (err) { toast(err.message) }
}
onMounted(load)
</script>

<template>
  <PageBanner :src="photos.reader.src" :alt="photos.reader.alt" kicker="Command centre" title="Desk" lede="Run the edition from here. Settings are stored with the competition, not in the page code." />
  <div class="wrap">
    <p v-if="demo" class="notice">Demo data in this browser. Payments marked demo are not Paystack receipts.</p>
    <div class="tabbar" style="margin: 0.8rem 0">
      <button v-for="t in ['overview', 'people', 'payments', 'results', 'messages', 'settings', 'audit']" :key="t" type="button" :class="{ on: tab === t }" @click="tab = t">{{ t }}</button>
    </div>

    <section v-if="tab === 'overview' && edition">
      <div class="stats quad">
        <div class="stat"><b>{{ people.filter(p => p.role === 'contestant').length }}</b><span>Contestants</span></div>
        <div class="stat"><b>{{ people.filter(p => p.contestant?.public).length }}</b><span>Published</span></div>
        <div class="stat"><b>{{ people.filter(p => p.contestant?.status === 'submitted').length }}</b><span>To review</span></div>
        <div class="stat"><b>{{ naira(payments.filter(p => p.status === 'successful').reduce((s, p) => s + p.amount, 0)) }}</b><span>Verified takings</span></div>
      </div>
      <button class="card toggle" type="button" @click="act(() => api.updateEdition({ registrationOpen: !edition.registrationOpen }))"><span>Registration</span><b :class="edition.registrationOpen ? 'on' : 'off'">{{ edition.registrationOpen ? 'Open' : 'Closed' }}</b></button>
      <button class="card toggle" type="button" @click="act(() => api.updateEdition({ submissionsOpen: !edition.submissionsOpen }))"><span>Submissions</span><b :class="edition.submissionsOpen ? 'on' : 'off'">{{ edition.submissionsOpen ? 'Open' : 'Closed' }}</b></button>
      <button class="card toggle" type="button" @click="act(() => api.updateEdition({ votingOpen: !edition.votingOpen }))"><span>Voting</span><b :class="edition.votingOpen ? 'on' : 'off'">{{ edition.votingOpen ? 'Open' : 'Closed' }}</b></button>
      <button class="card toggle" type="button" @click="act(() => api.updateEdition({ resultsPublished: !edition.resultsPublished }))"><span>Results page</span><b :class="edition.resultsPublished ? 'on' : 'off'">{{ edition.resultsPublished ? 'Public' : 'Hidden' }}</b></button>
      <button class="card toggle" type="button" @click="act(() => api.updateEdition({ showVoteCounts: !edition.showVoteCounts }))"><span>Live vote totals</span><b :class="edition.showVoteCounts ? 'on' : 'off'">{{ edition.showVoteCounts ? 'Shown' : 'Hidden' }}</b></button>
    </section>

    <section v-else-if="tab === 'people'">
      <article v-for="p in people" :key="p.id" class="card person">
        <strong>{{ p.fullName }}</strong>
        <p class="hint">{{ p.email }} · {{ p.role }}<span v-if="p.institution"> · {{ p.institution }}</span></p>
        <p v-if="p.contestant" class="hint">{{ p.contestant.code }} · {{ categoryLabel(p.contestant.category) }} · {{ p.contestant.status }}</p>
        <div class="row-actions">
          <select :value="p.role" @change="act(() => api.setRole(p.id, $event.target.value))">
            <option value="voter">Reader</option><option value="contestant">Contestant</option><option value="judge">Judge</option><option value="admin">Admin</option>
          </select>
          <template v-if="p.contestant">
            <button class="btn btn-primary slim" type="button" @click="act(() => api.setContestantStatus(p.contestant.id, 'published'))">Publish</button>
            <button class="btn btn-ghost slim" type="button" @click="act(() => api.setContestantStatus(p.contestant.id, 'rejected'))">Reject</button>
            <button class="btn btn-ghost slim" type="button" @click="act(() => api.issueCertificate({ userId: p.id, award: 'IWC27 contestant' }))">Certificate</button>
          </template>
        </div>
      </article>
    </section>

    <section v-else-if="tab === 'payments'">
      <article v-for="p in payments" :key="p.id" class="card person">
        <strong>{{ p.ref }}</strong>
        <p class="hint">{{ p.kind }} · {{ naira(p.amount) }} · {{ p.status }} · {{ p.provider }}<span v-if="p.units"> · {{ p.units }} votes</span></p>
      </article>
    </section>

    <section v-else-if="tab === 'results' && board">
      <p class="lead">Judge share {{ Math.round(edition.judgeWeight * 100) }}%. Vote share {{ Math.round(edition.voteWeight * 100) }}%. Vote method: {{ edition.voteMethod }}. The brief asks the organiser to confirm the normalisation method before results are final.</p>
      <article v-for="(row, i) in board.rows" :key="row.id" class="card person">
        <div class="spread"><strong>{{ i + 1 }}. {{ row.fullName }}</strong><span>{{ row.final == null ? '—' : row.final.toFixed(1) }}</span></div>
        <p class="hint">{{ row.title }} · judges {{ row.judgePoints == null ? 'awaiting' : row.judgePoints.toFixed(1) }} · votes {{ row.votePoints.toFixed(1) }} ({{ row.voteUnits }} units)</p>
      </article>
    </section>

    <section v-else-if="tab === 'messages'">
      <article v-for="m in messages" :key="m.id" class="card person">
        <strong>{{ m.name }}</strong>
        <p class="hint">{{ m.email }} · {{ m.createdAt }}</p>
        <p>{{ m.message }}</p>
      </article>
      <p v-if="!messages.length" class="notice">No messages yet.</p>
    </section>

    <section v-else-if="tab === 'settings' && edition">
      <label class="field"><span class="label">Theme</span><input v-model="edition.theme" /></label>
      <label class="field"><span class="label">Registration fee (naira)</span><input v-model.number="edition.feeNaira" type="number" /></label>
      <label class="field"><span class="label">Price per vote (naira)</span><input v-model.number="edition.voteUnitPrice" type="number" /></label>
      <label class="field"><span class="label">Vote method</span>
        <select v-model="edition.voteMethod"><option value="leader">Share of the leading total</option><option value="pool">Share of all votes</option></select>
      </label>
      <label class="field"><span class="label">Judge weight</span><input v-model.number="edition.judgeWeight" type="number" step="0.05" min="0" max="1" @change="edition.voteWeight = Math.round((1 - edition.judgeWeight) * 100) / 100" /></label>
      <button class="btn btn-primary" type="button" @click="act(() => api.updateEdition({ ...edition, prizes: edition.prizes.map((p) => ({ ...p })) }))">Save edition</button>
      <h2 style="margin-top: 1.4rem">Rubric</h2>
      <ol>
        <li v-for="r in rubric" :key="r.key"><strong>{{ r.label }}.</strong> {{ r.max }} points</li>
      </ol>
      <p class="hint">This rubric is a working default. The brief says the organiser still has to supply the approved criteria.</p>
    </section>

    <section v-else-if="tab === 'audit'">
      <article v-for="a in audit.slice(0, 40)" :key="a.id" class="card person">
        <strong>{{ a.action }}</strong>
        <p class="hint">{{ a.detail }} · {{ a.at }}</p>
      </article>
      <p v-if="!audit.length" class="notice">No sensitive actions yet.</p>
    </section>
  </div>
</template>
