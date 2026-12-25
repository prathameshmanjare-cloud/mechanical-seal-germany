import { useEffect } from 'react'
import { SITE_URL } from '../../shared/seo.mjs'

function upsert(selector, create) {
  let el = document.head.querySelector(selector)
  if (!el) {
    el = create()
    document.head.appendChild(el)
  }
  return el
}

// Sets <title>, meta description, canonical link and page language after a change of page in the browser.
// The first page arrives with its head filled in by the server.
export function useHead({ title, description, canonical, lang = 'en' }) {
  useEffect(() => {
    document.title = title
    document.documentElement.lang = lang
    upsert('meta[name="description"]', () => Object.assign(document.createElement('meta'), { name: 'description' })).content = description || ''
    upsert('link[rel="canonical"]', () => Object.assign(document.createElement('link'), { rel: 'canonical' })).href = new URL(canonical, SITE_URL).href
  }, [title, description, canonical, lang])
}
