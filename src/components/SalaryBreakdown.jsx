import { money, percent } from '../utils/explorer'
import Icon from './Icon'

export function CountrySelect({ rows, country, onChange, label }) {
  return <select aria-label={label} value={country.name} onChange={event => onChange(event.target.value)}>
    {rows.map(row => <option key={row.code} value={row.name}>{row.name}{row.net == null ? ' (no data)' : ''}</option>)}
  </select>
}

export default function SalaryBreakdown({ rows, country, onChange, average, compare }) {
  const { code, gross, net, keep, tax, source } = country
  const gap = Math.round(net - average)
  return <section className="panel detail" aria-label="Country breakdown">
    <div className="country">
      <span className="code">{code}</span>
      <CountrySelect {...{ rows, country, onChange }} label="Inspect country" />
      {source && <a href={source} target="_blank" rel="noreferrer" aria-label="Open salary source" title="Salary source"><Icon name="arrow" /></a>}
    </div>
    <div className="breakdown" aria-live="polite">
      {net == null ? <p>No salary figures are available for {country.name} at these gross salaries.</p> : <>
        <div className="ring" style={{ '--share': keep + '%' }}>
          <div><small>Monthly net pay</small><b>{money(net)}</b>
            <span>{gap === 0 ? 'At EU average' : money(Math.abs(gap)) + (gap > 0 ? ' above' : ' below') + ' EU avg.'}</span>
          </div>
        </div>
        <div className="line"><span>Gross salary</span><strong>{money(gross)}</strong></div>
        <div className="line"><span><i />Take-home</span><small>{percent(keep)}</small><strong>{money(net)}</strong></div>
        <div className="line"><span><i className="tax" />Tax & deductions</span><small>{percent(tax)}</small><strong>{money(gross - net)}</strong></div>
      </>}
    </div>
    <button className="compare" onClick={compare}><Icon name="compare" />Compare countries</button>
  </section>
}