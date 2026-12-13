/** Where to send someone who is not allowed into a staff desk. */
export function staffRedirect(user, role, fullPath) {
  const allowed = role === 'admin'
    ? user?.role === 'admin'
    : ['judge', 'admin'].includes(user?.role)
  if (allowed) return null
  return { name: 'login', query: { next: fullPath, as: role } }
}
