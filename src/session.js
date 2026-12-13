import { reactive } from 'vue'
import { api } from './lib/api.js'
import { defaultSettings } from './lib/settings.js'

export const session = reactive({
  user: null,
  settings: defaultSettings(),
  voteIds: [],
})

const listeners = new Set()

export function onIwc(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export async function refresh() {
  session.user = await api.currentUser()
  session.settings = await api.getSettings()
  session.voteIds = session.user && api.myVoteIds ? await api.myVoteIds() : []
}

export async function boot() {
  await api.init()
  await refresh()
  api.subscribe(async (ev) => {
    if (!ev || ev.type === 'auth' || ev.type === 'hydrate' || ev.type === 'settings' || ev.type === 'profile') {
      await refresh()
    } else if (ev.type === 'vote') {
      session.voteIds = session.user && api.myVoteIds ? await api.myVoteIds() : []
    }
    for (const fn of [...listeners]) {
      try { fn(ev) } catch (err) { console.error(err) }
    }
  })
}
