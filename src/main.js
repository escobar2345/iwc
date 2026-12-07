import { createApp } from 'vue'
import App from './App.vue'
import router from './router.js'
import { boot } from './session.js'
import './style.css'

const app = createApp(App)
app.use(router)

boot()
  .then(() => app.mount('#app'))
  .catch((err) => {
    const root = document.getElementById('app')
    root.textContent = err?.message || 'The competition site could not start.'
  })
