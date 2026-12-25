// Helpers over parsed page content ({ sections: [{ kind, h, blocks }] }).
export const introOf = (content) => content?.sections.find((s) => s.kind === 'intro')?.blocks.find((b) => b.p)?.p
export const ctaOf = (content) => content?.sections.find((s) => s.kind === 'cta')

// The Word export flattens some lists into one paragraph: "Lead text. - Term: description - Term: description".
// Returns { lead, items: [{ term, desc }] }, or null when the paragraph is plain prose.
export function inlineList(text) {
  const [lead, ...rest] = (text ?? '').split(/\s+-\s+(?=[^:]{2,80}:\s)/)
  if (!rest.length) return null
  return { lead, items: rest.map((t) => ({ term: t.slice(0, t.indexOf(':')).trim(), desc: t.slice(t.indexOf(':') + 1).trim() })) }
}

// The section that lists the pages below this one, and its texts by page title in lower case.
export const topicSection = (content) => content?.sections.find((s) => s.blocks.some((b) => inlineList(b.p)))
export function topicTexts(content) {
  const text = topicSection(content)?.blocks.find((b) => inlineList(b.p))?.p
  return Object.fromEntries((inlineList(text)?.items ?? []).map((x) => [x.term.toLowerCase(), x.desc]))
}
