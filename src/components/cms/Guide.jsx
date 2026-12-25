// Longer explanations (content/seo): text, lists and small tables, one row per heading.
import { Link } from 'react-router-dom'

const Go = ({ to, children }) => (to.startsWith('/') ? <Link to={to}>{children}</Link> : <a href={to}>{children}</a>)

export default function Guide({ blocks }) {
  return (
    <section className="spr-wrap pg-guide">
      {blocks.map((b) => (
        <article key={b.h}>
          <h2>{b.h}</h2>
          <div>
            {b.table && <Table rows={b.table} />}
            {b.p?.map((x) => <p key={x}>{x}</p>)}
            {b.ul && <ul>{b.ul.map((x) => <li key={x}>{x}</li>)}</ul>}
            {b.links && <p className="pg-guide__links">{b.links.map(([to, text]) => <Go key={to} to={to}>{text}</Go>)}</p>}
          </div>
        </article>
      ))}
    </section>
  )
}

function Table({ rows: [head, ...rows] }) {
  return (
    <div className="pg-guide__table" role="region" aria-label={head[0]} tabIndex={0}>
      <table>
        <thead><tr>{head.map((x) => <th key={x} scope="col">{x}</th>)}</tr></thead>
        <tbody>{rows.map(([first, ...more]) => <tr key={first}><th scope="row">{first}</th>{more.map((x, i) => <td key={i}>{x}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}
