const KEY = 'iwc_device'

export function deviceId() {
  try {
    let v = localStorage.getItem(KEY)
    if (!v) {
      v = crypto.randomUUID()
      localStorage.setItem(KEY, v)
    }
    return v
  } catch {
    return 'device-unknown'
  }
}
