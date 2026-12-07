export function createError(message, code = 'ERROR', extra = {}) {
  const err = new Error(message)
  err.code = code
  if (extra.fields) err.fields = extra.fields
  return err
}
