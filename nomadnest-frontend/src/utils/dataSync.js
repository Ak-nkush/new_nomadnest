const EVENT_NAME = 'nomadnest:data-changed'

export const emitDataChanged = (detail = {}) => {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail }))
}

export const onDataChanged = (handler) => {
  if (typeof window === 'undefined') return () => {}

  const wrapped = (event) => handler(event.detail || {})
  window.addEventListener(EVENT_NAME, wrapped)
  return () => window.removeEventListener(EVENT_NAME, wrapped)
}
