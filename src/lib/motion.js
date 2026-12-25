// Page motion. One system for every page, so components stay plain markup:
//   BLOCKS / ITEMS         rise into place as they scroll into view; items next to each other follow in turn
//   PHOTOS                 settle from a slight zoom inside their frame
//   data-reveal            opts any other element into the rise
//   data-count="38881"     counts up to the number once visible (text already holds the final value)
//   data-parallax, data-spotlight   see below
// Reveals run as browser animations and leave no class, style or attribute behind, so React and hover
// effects are not disturbed. Without JS everything is visible, and nothing moves under reduced motion.
import Lenis from 'lenis'

// Whole blocks. Never list an ancestor of the seal studio stage: it is sticky and can go full screen.
const BLOCKS = [
  '.hm-head', '.hm-studio', '.mp', '.fit', '.hm-note',
  '.pg-topics > h2', '.pg-checks__box', '.pg-details__box', '.pg-guide > *', '.pg-index > *', '.pg-legal > section',
  '.three > h2', '.facts__box', '.ways > div', '.ways > img', '.send', '.spr-more-links', '.spr-bar', '.catalog__bar',
  '.sa-head', '.sa-about__pic', '.sa-about__text', '.sa-versions > *',
]
// Items of a grid or list.
const ITEMS = [
  '.hm-tiles > *', '.pg-topics__grid > *', '.spr-grid > :not(.skel)', '.three__row > *', '.sa-summary__grid > *', '.sa-more__cards > *',
  '.footer__grid > *', '[data-reveal]',
]
const REVEAL = [...BLOCKS, ...ITEMS].join(', ')
const PHOTOS = '.has-photos .pg-topic img, .three figure img, .sa-about__pic img'
const EASE = 'cubic-bezier(.16, 1, .3, 1)'
const RISE = { opacity: 0, transform: 'translateY(28px)' }
const ZOOM = { transform: 'scale(1.09)' }

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const fmt = (n) => Math.round(n).toLocaleString('en')

function countUp(el) {
  const to = Number(el.dataset.count)
  if (!Number.isFinite(to)) return
  const start = performance.now()
  const dur = 1100
  const tick = (t) => {
    const p = Math.min(1, (t - start) / dur)
    el.textContent = fmt(to * (1 - (1 - p) ** 3))
    if (p < 1) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

let lenis = null

// Back to the top on a new page. Goes through Lenis, which would otherwise finish the old scroll first.
export function scrollToTop() {
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true })
  else window.scrollTo(0, 0)
}

// New page: the content fades in under the header. Opacity only, so sticky and fixed parts keep working.
export function enterPage() {
  if (!lenis) return // first load, or reduced motion
  document.querySelector('main')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' })
}

export function startMotion() {
  if (typeof window === 'undefined' || !('IntersectionObserver' in window) || reduced()) return
  document.documentElement.classList.add('motion')
  // Eases the mouse wheel. Touch keeps the phone's own scrolling; lists and menus that scroll inside keep theirs.
  lenis = new Lenis({ autoRaf: true, lerp: 0.12, allowNestedScroll: true })

  const held = new Map() // element -> its animation, waiting at the first frame
  const hold = (el) => {
    const photo = el.matches(PHOTOS)
    const anim = el.animate([photo ? ZOOM : RISE, {}], { duration: photo ? 1400 : 850, easing: EASE, fill: 'backwards' })
    anim.pause()
    held.set(el, anim)
    io.observe(el)
  }
  const release = (el, delay = 0) => {
    const anim = held.get(el)
    if (!anim) return
    held.delete(el)
    io.unobserve(el)
    anim.effect.updateTiming({ delay })
    anim.play()
  }
  const io = new IntersectionObserver((entries) => {
    const turn = new Map() // siblings that arrive together start one after another
    for (const e of entries) {
      if (!e.isIntersecting) continue
      const el = e.target
      if (el.dataset.count) { countUp(el); io.unobserve(el); continue }
      if (e.boundingClientRect.top < 0) { // reached from below: it has been passed already, so just show it
        held.get(el)?.cancel()
        held.delete(el)
        io.unobserve(el)
        continue
      }
      const n = turn.get(el.parentElement) ?? 0
      turn.set(el.parentElement, n + 1)
      release(el, el.matches(PHOTOS) ? 0 : Math.min(n, 5) * 75)
    }
  }, { rootMargin: '0px 0px -7% 0px' })

  const seen = new WeakSet()
  const scan = (root, first) => {
    const found = [...root.querySelectorAll(`${REVEAL}, ${PHOTOS}, [data-count]`)].filter((el) => !seen.has(el))
    // What is already on screen when the site opens stays put: it has been read since the first paint.
    const shown = first ? found.map((el) => el.getBoundingClientRect().top < window.innerHeight) : []
    found.forEach((el, i) => {
      seen.add(el)
      if (el.dataset.count) { el.textContent = '0'; io.observe(el) } else if (!shown[i]) hold(el)
    })
  }
  scan(document, true)
  new MutationObserver((muts) => {
    const roots = new Set()
    for (const m of muts) {
      for (const n of m.addedNodes) if (n.nodeType === 1 && n.isConnected) roots.add(n.parentElement)
      for (const n of m.removedNodes) if (n.nodeType === 1) for (const el of held.keys()) if (!el.isConnected) { io.unobserve(el); held.delete(el) }
    }
    roots.forEach((r) => r && scan(r))
  }).observe(document.body, { childList: true, subtree: true })
  // Paper has no scrolling: print everything.
  window.addEventListener('beforeprint', () => held.forEach((a, el) => { a.cancel(); held.delete(el) }))

  // Scroll parallax: [data-parallax="0.1"] drifts by factor × its distance from the viewport centre (--py).
  let ticking = false
  const drift = () => {
    ticking = false
    const vh = window.innerHeight
    document.querySelectorAll('[data-parallax]').forEach((el) => {
      const r = el.getBoundingClientRect()
      if (r.bottom < -200 || r.top > vh + 200) return
      const y = (r.top + r.height / 2 - vh / 2) * Number(el.dataset.parallax || 0.1)
      el.style.setProperty('--py', `${y.toFixed(1)}px`)
    })
  }
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(drift) } }
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll, { passive: true })
  onScroll()

  // Pointer spotlight: one delegated listener, cheap CSS variables.
  document.addEventListener(
    'pointermove',
    (e) => {
      const el = e.target.closest?.('[data-spotlight]')
      if (!el) return
      const r = el.getBoundingClientRect()
      el.style.setProperty('--mx', `${e.clientX - r.left}px`)
      el.style.setProperty('--my', `${e.clientY - r.top}px`)
    },
    { passive: true },
  )
}
