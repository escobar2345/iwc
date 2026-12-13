import { createApp } from 'vue'
import App from './App.vue'
import router from './router.js'
import { boot } from './session.js'
import './style.css'

const app = createApp(App)
app.use(router)

function showOffline() {
  const root = document.getElementById('app')
  root.innerHTML = ''
  const page = document.createElement('main')
  page.style.cssText = 'min-height:100dvh;display:grid;place-items:center;padding:2rem 1.25rem;background:#0b2f6b;color:#f7f1e6;font-family:Georgia, "Times New Roman", serif;text-align:center;'
  const card = document.createElement('section')
  card.style.cssText = 'max-width:28rem;padding:2rem 1.4rem;border:1px solid rgba(224,188,92,0.55);border-radius:20px;background:rgba(6,18,48,0.45);'
  const kicker = document.createElement('p')
  kicker.textContent = 'IWC27'
  kicker.style.cssText = 'letter-spacing:0.18em;text-transform:uppercase;color:#f3e0a8;font-family:system-ui,sans-serif;font-size:0.75rem;margin:0 0 0.8rem;'
  const title = document.createElement('h1')
  title.textContent = "We couldn't connect. Please try again."
  title.style.cssText = 'font-size:clamp(1.8rem, 6vw, 2.6rem);line-height:1.1;font-weight:560;margin:0 0 0.8rem;'
  const copy = document.createElement('p')
  copy.textContent = 'The competition desk did not answer. Check your connection, then try once more.'
  copy.style.cssText = 'font-family:system-ui,sans-serif;line-height:1.5;margin:0 0 1.2rem;'
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = 'Try again'
  button.style.cssText = 'min-height:48px;padding:0.7rem 1.3rem;border:0;border-radius:999px;background:#e0bc5c;color:#1a1408;font:650 1rem system-ui,sans-serif;cursor:pointer;'
  button.addEventListener('click', () => window.location.reload())
  card.append(kicker, title, copy, button)
  page.append(card)
  root.append(page)
}

boot()
  .then(() => app.mount('#app'))
  .catch(() => showOffline())
