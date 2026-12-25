// Desktop shows the design at 95%: the look of the browser's own 95% zoom, at the normal 100% setting.
// Every px length becomes calc(<n>px * var(--u)); --u (src/index.css) is .95 from FROM upwards and 1 on
// phones and tablets, where smaller text would be harder to read. Breakpoints from 1000px move by the same
// factor, so each layout starts at the same moment as under browser zoom. Styles are still written at full size.
export const SCALE = 0.95
const PX = /(?<![\w#.-])-?(?:\d+\.\d+|\d+|\.\d+)px\b/g
const KEEP = /url\([^)]*\)|"[^"]*"|'[^']*'/g // addresses and strings stay as they are

const lengths = (text) => text.replace(PX, (px) => {
  const n = Math.abs(parseFloat(px))
  // Hairlines would blur or vanish; 999px stands for "fully round".
  return n <= 2 || n >= 999 && n <= 9999 && /^-?9+px$/.test(px) ? px : `calc(${px} * var(--u))`
})
const value = (text) => {
  let out = '', at = 0
  for (const m of text.matchAll(KEEP)) { out += lengths(text.slice(at, m.index)) + m[0]; at = m.index + m[0].length }
  return out + lengths(text.slice(at))
}
const breakpoints = (params) => params.replace(/(min|max)-width:\s*(\d+)px/g, (all, side, n) => {
  if (n < 1000) return all
  return `${side}-width: ${side === 'max' ? Math.round(n * SCALE) : Math.round((n - 1) * SCALE) + 1}px`
})

const DONE = Symbol('scaled')
export const desktopScale = () => ({
  postcssPlugin: 'desktop-scale',
  Once(root) {
    if (root[DONE]) return
    root[DONE] = true
    root.walkDecls((d) => { if (d.value.includes('px') && d.prop !== '--u') d.value = value(d.value) })
    root.walkAtRules('media', (r) => { r.params = breakpoints(r.params) })
  },
})
desktopScale.postcss = true
