import { reactive } from 'vue'

export const toasts = reactive([])
let n = 0

export function toast(message) {
  const id = ++n
  toasts.push({ id, message })
  setTimeout(() => {
    const i = toasts.findIndex((t) => t.id === id)
    if (i >= 0) toasts.splice(i, 1)
  }, 3800)
}
