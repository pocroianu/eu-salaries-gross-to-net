import { Button, Card, CardTitle, EmptyState, SegmentedControl, Switch } from '@pocroianu/blood-ui/preact'
import { metrics, percent, money } from '../utils/explorer'
import Icon from './Icon'

export default function Rankings({ rows, country, inspect, filters, setFilters }) {
  const { query, metric, descending, euOnly } = filters
  const update = changes => setFilters(current => ({ ...current, ...changes }))
  const filtered = rows.filter(row => (!euOnly || row.eu) &&
    (row.name + ' ' + row.code).toLowerCase().includes(query.trim().toLowerCase()))
  filtered.sort((a, b) => {
    if (a[metric] == null || b[metric] == null) return Number(a[metric] == null) - Number(b[metric] == null)
    return (a[metric] - b[metric]) * (descending ? -1 : 1) || a.name.localeCompare(b.name)
  })

  return <Card className="rankings">
    <div className="tools">
      <CardTitle>Country rankings</CardTitle>
      <label className="search"><Icon name="search" /><input type="search" placeholder="Find a country" aria-label="Find a country" value={query} onChange={e => update({ query: e.target.value })} /></label>
      <Switch label="EU only" checked={euOnly} onCheckedChange={euOnly => update({ euOnly })} />
      <Button variant="outline" size="sm" onClick={() => update({ descending: !descending })}>
        <Icon name="sort" />{descending ? 'High to low' : 'Low to high'}
      </Button>
      <SegmentedControl label="Sort by" value={metric} onChange={metric => update({ metric })}
        options={Object.entries(metrics).map(([value, [label]]) => ({ value, label }))} />
    </div>
    <div className="rank headings"><span>#</span><span>Country</span><span>Share of gross</span><span>Gross</span><span>Net pay</span><span>Tax rate</span><span>Take-home</span></div>
    {filtered.map((row, i) => <button key={row.code} className="rank" aria-pressed={row === country} onClick={() => inspect(row.name)}>
      <span>{row[metric] == null ? '–' : i + 1}</span><strong>{row.name}</strong>
      <span className="bar">{row.net != null && <span style={{ transform: 'scaleX(' + row.keep / 100 + ')' }} />}</span>
      <span>{money(row.gross)}</span><b>{money(row.net)}</b><span>{percent(row.tax)}</span><span>{percent(row.keep)}</span>
    </button>)}
    {!filtered.length && <EmptyState title="No matching countries">Try another name or country code.</EmptyState>}
  </Card>
}