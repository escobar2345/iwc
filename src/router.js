import { createRouter, createWebHistory } from 'vue-router'
import { session } from './session.js'
import HomeView from './views/HomeView.vue'
import RegisterView from './views/RegisterView.vue'
import LoginView from './views/LoginView.vue'
import RulesView from './views/RulesView.vue'
import ConsentView from './views/ConsentView.vue'
import EntriesView from './views/EntriesView.vue'
import EntryView from './views/EntryView.vue'
import DashboardView from './views/DashboardView.vue'
import SubmitView from './views/SubmitView.vue'
import JudgeView from './views/JudgeView.vue'
import AdminView from './views/AdminView.vue'
import ResultsView from './views/ResultsView.vue'
import NotFoundView from './views/NotFoundView.vue'

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior() { return { top: 0 } },
  routes: [
    { path: '/', name: 'home', component: HomeView, meta: { title: 'IWC 2026' } },
    { path: '/register', name: 'register', component: RegisterView, meta: { title: 'Register' } },
    { path: '/login', name: 'login', component: LoginView, meta: { title: 'Sign in' } },
    { path: '/rules', name: 'rules', component: RulesView, meta: { title: 'Rules' } },
    { path: '/consent', name: 'consent', component: ConsentView, meta: { title: 'Consent' } },
    { path: '/entries', name: 'entries', component: EntriesView, meta: { title: 'Vote' } },
    { path: '/e/:code', name: 'entry', component: EntryView, meta: { title: 'Entry' } },
    { path: '/vote/:code', redirect: (to) => ({ name: 'entry', params: { code: to.params.code } }) },
    { path: '/dashboard', name: 'dashboard', component: DashboardView, meta: { title: 'Dashboard', auth: true } },
    { path: '/submit', name: 'submit', component: SubmitView, meta: { title: 'Submit', auth: true, contestant: true } },
    { path: '/judge', name: 'judge', component: JudgeView, meta: { title: 'Judges', auth: true, role: 'judge' } },
    { path: '/admin', name: 'admin', component: AdminView, meta: { title: 'Admin', auth: true, role: 'admin' } },
    { path: '/results', name: 'results', component: ResultsView, meta: { title: 'Results' } },
    { path: '/:pathMatch(.*)*', name: 'missing', component: NotFoundView, meta: { title: 'Not found' } },
  ],
})

function roleHome(user) {
  if (user?.role === 'admin') return { name: 'admin' }
  if (user?.role === 'judge') return { name: 'judge' }
  if (user?.role === 'contestant') return { name: 'dashboard' }
  return { name: 'entries' }
}

router.beforeEach((to) => {
  const user = session.user
  if (to.name === 'login' && user) {
    const next = typeof to.query.next === 'string' ? to.query.next : ''
    if (next.startsWith('/') && !next.startsWith('//')) return next
    return roleHome(user)
  }
  if (to.meta.auth && !user) return { name: 'login', query: { next: to.fullPath } }
  if (to.meta.role === 'admin' && user?.role !== 'admin') {
    return user ? { name: 'home', query: { denied: 'desk' } } : { name: 'login', query: { next: to.fullPath } }
  }
  if (to.meta.role === 'judge' && !['judge', 'admin'].includes(user?.role)) {
    return user ? { name: 'home', query: { denied: 'judges' } } : { name: 'login', query: { next: to.fullPath } }
  }
  if (to.meta.contestant && user && !['contestant', 'admin'].includes(user.role)) {
    return { name: 'register', query: { next: to.fullPath, as: 'contestant' } }
  }
  return true
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · Inter-Textual Writing Competition` : 'Inter-Textual Writing Competition'
})

export default router
