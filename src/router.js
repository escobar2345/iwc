import { createRouter, createWebHistory } from 'vue-router'
import { session } from './session.js'
import { staffRedirect } from './lib/access.js'
import HomeView from './views/HomeView.vue'
import RegisterView from './views/RegisterView.vue'
import LoginView from './views/LoginView.vue'
import ForgotView from './views/ForgotView.vue'
import ResetView from './views/ResetView.vue'
import PayReturnView from './views/PayReturnView.vue'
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
import ContestantsView from './views/ContestantsView.vue'
import ContestantView from './views/ContestantView.vue'
import ContestantLoginView from './views/ContestantLoginView.vue'
import VoteView from './views/VoteView.vue'
import InfoView from './views/InfoView.vue'

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior() { return { top: 0 } },
  routes: [
    { path: '/', name: 'home', component: HomeView, meta: { title: 'IWC 2026' } },
    { path: '/register', name: 'register', component: RegisterView, meta: { title: 'Register' } },
    { path: '/login', name: 'login', component: LoginView, meta: { title: 'Sign in' } },
    { path: '/login/contestant', name: 'contestant-login', component: ContestantLoginView, meta: { title: 'Contestant sign in' } },
    { path: '/forgot', name: 'forgot', component: ForgotView, meta: { title: 'Reset password' } },
    { path: '/reset', name: 'reset', component: ResetView, meta: { title: 'New password' } },
    { path: '/pay/return', name: 'pay-return', component: PayReturnView, meta: { title: 'Payment' } },
    { path: '/rules', name: 'rules', component: RulesView, meta: { title: 'Rules' } },
    { path: '/consent', name: 'consent', component: ConsentView, meta: { title: 'Consent' } },
    { path: '/about', name: 'about', component: InfoView, meta: { title: 'About' } },
    { path: '/iwc27', name: 'edition', component: InfoView, meta: { title: 'IWC27' } },
    { path: '/categories', name: 'categories', component: InfoView, meta: { title: 'Categories' } },
    { path: '/how-it-works', name: 'how', component: InfoView, meta: { title: 'How it works' } },
    { path: '/contestants', name: 'contestants', component: ContestantsView, meta: { title: 'Contestants' } },
    { path: '/contestants/:code', name: 'contestant', component: ContestantView, meta: { title: 'Contestant' } },
    { path: '/entries', redirect: '/contestants' },
    { path: '/e/:code', redirect: (to) => `/contestants/${to.params.code}` },
    { path: '/vote', redirect: '/contestants' },
    { path: '/vote/:code', name: 'vote', component: VoteView, meta: { title: 'Vote' } },
    { path: '/judges', name: 'judges', component: InfoView, meta: { title: 'Judges' } },
    { path: '/news', name: 'news', component: InfoView, meta: { title: 'News' } },
    { path: '/sponsors', name: 'sponsors', component: InfoView, meta: { title: 'Sponsors' } },
    { path: '/gallery', name: 'gallery', component: InfoView, meta: { title: 'Gallery' } },
    { path: '/faq', name: 'faq', component: InfoView, meta: { title: 'FAQ' } },
    { path: '/contact', name: 'contact', component: InfoView, meta: { title: 'Contact' } },
    { path: '/terms', name: 'terms', component: InfoView, meta: { title: 'Terms' } },
    { path: '/privacy', name: 'privacy', component: InfoView, meta: { title: 'Privacy' } },
    { path: '/certificate/verify/:code', name: 'verify', component: InfoView, meta: { title: 'Verify certificate' } },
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
  if (to.name === 'login' && user && !to.query.as) {
    const next = typeof to.query.next === 'string' ? to.query.next : ''
    if (next.startsWith('/') && !next.startsWith('//')) return next
    return roleHome(user)
  }
  if (to.name === 'contestant-login' && user?.role === 'contestant') return { name: 'dashboard' }
  if (to.meta.auth && !user && !to.meta.role) return { name: 'login', query: { next: to.fullPath } }
  if (to.meta.role) {
    const gate = staffRedirect(user, to.meta.role, to.fullPath)
    if (gate) return gate
  }
  if (to.meta.contestant && user && !['contestant', 'admin'].includes(user.role)) {
    return { name: 'register', query: { next: to.fullPath, as: 'contestant' } }
  }
  return true
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · Inter-Tertiary Writing Competition` : 'Inter-Tertiary Writing Competition'
})

export default router
