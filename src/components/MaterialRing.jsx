// Small face-ring icon: left half rotating face, right half stationary face.
export default function MaterialRing({ faces }) {
  const half = { cx: 17, cy: 17, r: 12, fill: 'none', strokeWidth: 8, strokeDasharray: '37.7 37.7' }
  return (
    <svg className="matring" width="36" height="36" viewBox="0 0 34 34" aria-hidden="true">
      <circle {...half} stroke={faces[0]} transform="rotate(90 17 17)" />
      <circle {...half} stroke={faces[1]} transform="rotate(-90 17 17)" />
      <circle cx="17" cy="17" r="16" fill="none" stroke="#8494a8" />
      <circle cx="17" cy="17" r="8" fill="none" stroke="#8494a8" />
    </svg>
  )
}
