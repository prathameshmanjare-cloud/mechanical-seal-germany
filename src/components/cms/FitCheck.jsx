// "Same size, different seal": one Type 13 / 13N shaft size in its four material versions, compared line by line.
// scripts/build-content.mjs stops the build if the four versions ever differ in dimensions.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, X } from 'lucide-react'
import { homeData } from '../../lib/site'

const [shaft, , seat, length] = homeData.typ13.find(([d]) => d === 50) ?? homeData.typ13[0]
// Material code of the article number: rotating face, stationary face, elastomer.
const SEALS = {
  'CAR-CER-NBR': ['Carbon', 'Ceramic', 'NBR'],
  'CAR-SIC-FKM': ['Carbon', 'Silicon carbide', 'FKM'],
  'SIC-SIC-FKM': ['Silicon carbide', 'Silicon carbide', 'FKM'],
  'TC-TC-EPDM': ['Tungsten carbide', 'Tungsten carbide', 'EPDM'],
}
const OLD = 'CAR-CER-NBR'
const SIZES = [['Shaft diameter', shaft], ['Seat diameter', seat], ['Installed length', length]]
const PARTS = ['Rotating face', 'Stationary face', 'Elastomer']
const image = (code) => `/img/seals/hero/${code === OLD ? 'multi' : `multi-${code}`}.webp`
const article = (code) => `/product/SAP-MSP-TYP-13-13N-${code}-D${shaft}/`

function Row({ label, left, right }) {
  const same = left === right
  return (
    <tr className={same ? '' : 'is-off'}>
      <td>{left}</td>
      <th scope="row"><div>{label}<span>{same ? <Check size={16} aria-label="the same" /> : <X size={16} aria-label="different" />}</span></div></th>
      <td key={right}>{right}</td>
    </tr>
  )
}

export default function FitCheck() {
  const [code, setCode] = useState('SIC-SIC-FKM')
  const off = SEALS[code].filter((m, i) => m !== SEALS[OLD][i]).length
  return (
    <div className="fit">
      <figure className="fit-seal">
        <figcaption>Old seal</figcaption>
        <img src={image(OLD)} alt="Multi-spring mechanical seal with carbon face, ceramic seat and NBR O-rings" width="1200" height="900" loading="lazy" />
      </figure>

      <div className="fit-table">
        <table>
          <caption>Type 13 / 13N compared: old seal and replacement</caption>
          <thead><tr><th scope="col">Old seal</th><td /><th scope="col">Replacement</th></tr></thead>
          <tbody>
            {SIZES.map(([label, mm]) => <Row key={label} label={label} left={`${mm} mm`} right={`${mm} mm`} />)}
            {PARTS.map((label, i) => <Row key={label} label={label} left={SEALS[OLD][i]} right={SEALS[code][i]} />)}
          </tbody>
        </table>
        <p className="fit-result" aria-live="polite">Same size, but {off} of 3 materials differ.</p>
      </div>

      <figure className="fit-seal">
        <figcaption>Replacement</figcaption>
        <img key={code} src={image(code)} alt={`Multi-spring mechanical seal, ${SEALS[code].join(', ')}`} width="1200" height="900" loading="lazy" />
      </figure>

      <div className="fit-foot">
        <fieldset>
          <legend>Try another replacement</legend>
          {Object.keys(SEALS).filter((c) => c !== OLD).map((c) => (
            <label key={c}><input type="radio" name="fit" value={c} checked={c === code} onChange={() => setCode(c)} /><span>{c.replaceAll('-', ' / ').replace(/SIC/g, 'SiC')}</span></label>
          ))}
          <Link to={article(code)}>View article</Link>
        </fieldset>
        <div>
          <p>Medium, temperature, pressure and speed decide which one is right.</p>
          <Link className="hm-btn hm-btn--yellow" to="/oem-replacement/find-a-replacement/">Find my replacement <ArrowRight size={18} /></Link>
        </div>
      </div>
    </div>
  )
}
