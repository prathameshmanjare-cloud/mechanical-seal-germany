// Homepage hero visual: the Type 13 / 13N seal pulled apart along a shaft (pipeline/blender/hero_seal.py).
// One em is one model millimetre. The render is orthographic, so parts slide along the shaft with plain translates.
import art from './heroSeal.json'

const [SX, SY] = art.step
// Distance each part has moved along the shaft; painted from the far end to the near end.
const PARTS = [['shaft', 0], ['unit', -16], ['oring', -4], ['face', 6], ['seat', 22]]

export default function HeroSeal({ d }) {
  return (
    <div className="hs" role="img" aria-label="Type 13 multi-spring mechanical seal pulled apart on a shaft: spring unit, O-ring, carbon face and ceramic seat">
      <div className="hs__axis" style={{ scale: `${0.88 + 0.13 * Math.sqrt((d - 10) / 110)}` }}>
        {PARTS.map(([name, move]) => {
          const [x, y, w, h] = art.layers[name]
          return (
            <img
              key={name} src={`/img/home/hero/${name}.webp`} alt="" draggable="false" fetchPriority="high"
              style={{ left: `${x + move * SX}em`, top: `${y + move * SY}em`, width: `${w}em`, height: `${h}em`, '--fx': `${-move * SX}em`, '--fy': `${-move * SY}em` }}
            />
          )
        })}
        <span className="hs__dim" style={{ left: `${80 * SX}em`, top: `${80 * SY}em` }}><b data-allow-widow>Ø {d} mm</b></span>
      </div>
    </div>
  )
}
