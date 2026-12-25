// Data the server put into the page, so the first render needs no request. Keys are the JSON addresses.
let store = null
export const setPreload = (data) => { store = data }
export function preloaded(url) {
  if (store === null && typeof document !== 'undefined') {
    const el = document.getElementById('page-data')
    store = el ? JSON.parse(el.textContent) : {}
  }
  return store?.[url] ?? null
}
