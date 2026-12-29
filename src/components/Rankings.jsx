import { useState } from 'react'
import { metrics, percent, money } from '../utils/explorer'
import Icon from './Icon'

export default function Rankings({ rows, country, inspect }) {
  const [query, setQuery] = useState('')
  const [metric, setMetric] = useState('net')
  const [descending, setDescending] = useState(true)
  const [euOnly, setEuOnly] = useState(false)
  const filtered = rows.filter(row => (!euOnly || row.eu) &&
    (row.name + ' ' + row.code).toLowerCase().includes(query.trim().toLowerCase()))
  filtered.sort((a, b) => {
    if (a[metric] == null || b[metric] == null) return Number(a[metric] == null) - Number(b[metric] == null)
    return (a[metric] - b[metric]) * (descending ? -1 : 1) || a.name.localeCompare(b.name)
  })

  return <section className="panel rankings">
    <div className="tools">
      <h2>Country rankings</h2>
      <label className="search"><Icon name="search" /><input type="search" placeholder="Find a country" aria-label="Find a country" value={query} onChange={e => setQuery(e.target.value)} /></label>
      <button aria-pressed={euOnly} onClick={() => setEuOnly(!euOnly)}>EU only</button>
      <select aria-label="Sort by" value={metric} onChange={e => setMetric(e.target.value)}>
        {Object.entries(metrics).map(([key, [title]]) => <option key={key} value={key}>{title}</option>)}
      </select>
      <button onClick={() => setDescending(!descending)}><Icon name="sort" />{descending ? 'High to low' : 'Low to high'}</button>
    </div>
    <div className="rank headings"><span>#</span><span>Country</span><span>Share of gross</span><span>Gross</span><span>Net pay</span><span>Tax rate</span><span>Take-home</span></div>
    {filtered.map((row, i) => <button key={row.code} className="rank" aria-pressed={row === country} onClick={() => inspect(row.name, true)}>
      <span>{row[metric] == null ? '–' : i + 1}</span><strong>{row.name}</strong>
      <span className="bar">{row.net != null && <span style={{ width: row.keep + '%' }} />}</span>
      <span>{money(row.gross)}</span><b>{money(row.net)}</b><span>{percent(row.tax)}</span><span>{percent(row.keep)}</span>
    </button>)}
    {!filtered.length && <p>No matching countries. Try another name or country code.</p>}
  </section>
}