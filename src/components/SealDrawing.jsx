// Own schematic of a spring seal on a shaft, labelled with the supplied designations (d1, d3, d7, l1, l3, l4).
// Deliberately generic and not to scale: it explains which value is which, it is not a manufacturing drawing.
const COILS = [104, 126, 148, 170]

function Dim({ x1, y1, x2, y2, label, tx, ty }) {
  return (
    <g>
      <line className="sdraw__dim" x1={x1} y1={y1} x2={x2} y2={y2} markerStart="url(#sdraw-arrow)" markerEnd="url(#sdraw-arrow)" />
      <text x={tx} y={ty}>{label}</text>
    </g>
  )
}

export default function SealDrawing() {
  return (
    <svg className="sdraw" viewBox="0 0 420 240" role="img" aria-label="Schematic cross-section showing dimensions d1, d3, d7, l1, l3 and l4, not to scale">
      <defs>
        <marker id="sdraw-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 1 L8 4 L0 7 Z" fill="#1d2b44" />
        </marker>
      </defs>

      {/* seat */}
      <rect x="296" y="30" width="54" height="140" rx="3" fill="#bcd9f5" stroke="#1d2b44" />
      {/* seal ring housing and face */}
      <path d="M200 46 H262 V72 H296 V128 H262 V154 H200 Z" fill="#f4c83f" stroke="#1d2b44" />
      <rect x="262" y="58" width="34" height="84" fill="#4a4f58" stroke="#1d2b44" />
      {/* retainer */}
      <rect x="80" y="40" width="16" height="120" fill="#7fa9d8" stroke="#1d2b44" />
      {/* spring */}
      {COILS.map((x) => (
        <g key={x} fill="none" stroke="#1d2b44" strokeWidth="5" strokeLinecap="round">
          <path d={`M${x} 68 L${x + 14} 46`} />
          <path d={`M${x} 154 L${x + 14} 132`} />
        </g>
      ))}
      {/* shaft */}
      <rect x="68" y="72" width="306" height="56" fill="#fff" stroke="#1d2b44" />
      <line x1="56" y1="100" x2="386" y2="100" stroke="#1d2b44" strokeDasharray="12 4 2 4" />

      <g className="sdraw__ext">
        <path d="M80 40 H26 M80 160 H26 M68 72 H54 M68 128 H54 M350 30 H400 M350 170 H400 M80 164 V220 M200 158 V220 M296 174 V220 M350 174 V220" />
      </g>
      <Dim x1="32" y1="40" x2="32" y2="160" label="d3" tx="8" ty="104" />
      <Dim x1="62" y1="72" x2="62" y2="128" label="d1" tx="40" ty="104" />
      <Dim x1="394" y1="30" x2="394" y2="170" label="d7" tx="400" ty="104" />
      <Dim x1="80" y1="190" x2="200" y2="190" label="l3" tx="134" ty="184" />
      <Dim x1="80" y1="214" x2="296" y2="214" label="l1" tx="210" ty="208" />
      <Dim x1="296" y1="214" x2="350" y2="214" label="l4" tx="316" ty="208" />
    </svg>
  )
}
