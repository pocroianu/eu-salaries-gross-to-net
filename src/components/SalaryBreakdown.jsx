import {
  AnimatedNumber, Badge, BreakdownBar, BreakdownList, BreakdownRow, Button,
  Card, CardContent, CardFooter, CardHeader, EmptyState, Separator,
} from '@pocroianu/blood-ui/preact'
import { money, percent } from '../utils/explorer'
import Icon from './Icon'

export default function SalaryBreakdown({ rows, country, onChange, average, compare, label }) {
  const { code, name, gross, net, tax, source } = country
  const gap = Math.round(net - average)
  return <Card className="detail" aria-label={name + ' breakdown'}>
    <CardHeader>
      <Badge tone="accent">{code}</Badge>
      <select aria-label={label} value={name} onChange={event => onChange(event.target.value)}>
        {rows.map(row => <option key={row.code} value={row.name}>{row.name}{row.net == null ? ' (no data)' : ''}</option>)}
      </select>
    </CardHeader>
    {net == null ? <EmptyState title={'No salary data for ' + name}>
      The 2025 dataset has no observations for this country. Choose another country to see its take-home pay.
    </EmptyState> : <CardContent>
      <div className="net">
        Monthly net pay
        <AnimatedNumber instant value={net} format={money} />
        {gap === 0 ? 'At the EU average' : money(Math.abs(gap)) + (gap > 0 ? ' above' : ' below') + ' the EU average'}
      </div>
      <Separator />
      <BreakdownBar label={name + ' gross salary'} format={money} locale="en-IE" items={[
        { label: 'Take-home', value: net },
        { label: 'Deductions', value: gross - net, color: 'var(--pui-series-2)' },
      ]} />
      <BreakdownList>
        <BreakdownRow label="Gross salary" value={money(gross)} />
        <BreakdownRow label="Effective tax rate" value={percent(tax)} emphasis="subtotal" />
      </BreakdownList>
    </CardContent>}
    {(source || compare) && <CardFooter>
      {source && <a href={source} target="_blank" rel="noreferrer">Source calculator</a>}
      {compare && <Button onClick={compare}><Icon name="compare" />Compare countries</Button>}
    </CardFooter>}
  </Card>
}
