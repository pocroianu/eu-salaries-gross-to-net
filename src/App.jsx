import { useState, useRef, useEffect } from 'react'
import SalaryInput from './components/SalaryInput'
import SalaryBreakdown, { CountrySelect } from './components/SalaryBreakdown'
import EuropeanMap from './components/EuropeanMap'
import Rankings from './components/Rankings'
import Icon from './components/Icon'
import { countries, metrics, money, percent } from './utils/explorer'
import './App.css'

function Stat({ icon, title, value, note }) {
  return <div className={'stat ' + icon}>
    <small><Icon name={icon} />{title}</small>
    <div><b>{value}</b> <span>{note}</span></div>
  </div>
}

function App() {
  const [gross, setGross] = useState(2000)
  const [selected, setSelected] = useState('Germany')
  const [other, setOther] = useState('France')
  const [light, setLight] = useState(() => {
    try { return localStorage.getItem('salary-theme') === 'light' } catch { return false }
  })
  const method = useRef(null)
  const comparison = useRef(null)
  const detail = useRef(null)

  useEffect(() => {
    const theme = light ? 'light' : 'dark'
    document.documentElement.dataset.theme = theme
    try { localStorage.setItem('salary-theme', theme) } catch { /* Storage is optional. */ }
  }, [light])

  const rows = countries(gross)
  const eu = rows.filter(row => row.eu && row.net != null).sort((a, b) => a.tax - b.tax)
  const average = eu.reduce((sum, row) => sum + row.net, 0) / eu.length
  const country = rows.find(row => row.name === selected)
  const second = rows.find(row => row.name === other)
  const low = eu[0]
  const high = eu.at(-1)

  function inspect(name, fromRanking = false) {
    setSelected(name)
    if (fromRanking || window.matchMedia('(max-width: 900px)').matches) {
      detail.current.scrollIntoView({ block: 'center' })
      detail.current.focus({ preventScroll: true })
    }
  }

  return <>
    <header><div className="wrap mast">
      <div className="brand"><img src={import.meta.env.BASE_URL + 'favicon.svg'} alt="" />EU Salaries</div>
      <button onClick={() => method.current.showModal()}><Icon name="info" />Methodology</button>
      <button className="square" aria-label={'Switch to ' + (light ? 'dark' : 'light') + ' theme'} onClick={() => setLight(!light)}><Icon name={light ? 'moon' : 'sun'} /></button>
    </div></header>
    <main className="wrap">
      <div className="intro">
        <div><h1>Take-home pay across <em>Europe</em></h1>
          <p>Compare what’s left after taxes and deductions at the same gross salary.</p>
        </div>
        <SalaryInput gross={gross} onChange={setGross} />
      </div>
      <section className="panel stats" aria-label="Monthly highlights">
        <Stat icon="euro" title="EU average net" value={money(average)} note={eu.length + ' countries'} />
        <Stat icon="down" title="Lowest EU tax rate" value={percent(low.tax)} note={low.name} />
        <Stat icon="up" title="Highest EU tax rate" value={percent(high.tax)} note={high.name} />
        <Stat icon="pin" title="Selected net pay" value={money(country.net)} note={selected} />
      </section>
      <div className="explorer">
        <EuropeanMap {...{ rows, country, average, inspect }} />
        <div ref={detail} tabIndex={-1}>
          <SalaryBreakdown {...{ rows, country, average }} onChange={setSelected} compare={() => {
            if (other === selected) setOther(selected === 'France' ? 'Germany' : 'France')
            comparison.current.showModal()
          }} />
        </div>
      </div>
      <Rankings {...{ rows, country, inspect }} />
      <footer>2025 salary scenarios · Single person, age 30, no children, living in the capital. Figures are illustrative and individual results may differ.</footer>
    </main>
    <dialog ref={method} aria-labelledby="method-title">
      <button className="square" aria-label="Close" onClick={() => method.current.close()}><Icon name="close" /></button>
      <h2 id="method-title">Methodology</h2>
      <p>The dataset uses three monthly gross salaries in euros for a single 30-year-old with no children living in the capital. The scenarios are labeled 2025. Some currency conversions date from January 2024.</p>
      <p>Take-home share is net pay divided by gross pay. The effective tax rate includes all deductions in the gap between gross and net. Values are rounded for display.</p>
      <p>EU figures give equal weight to the 25 members with data. Ireland and Finland have no observations. Iceland, Switzerland and the UK are shown for comparison only.</p>
      <p>Use the arrow beside a country’s name to visit its source calculator. These estimates are for information only.</p>
    </dialog>
    <dialog ref={comparison} aria-labelledby="compare-title">
      <button className="square" aria-label="Close" onClick={() => comparison.current.close()}><Icon name="close" /></button>
      <h2 id="compare-title">Compare countries</h2>
      <div className="pair">
        <CountrySelect rows={rows} country={country} onChange={setSelected} label="First country" />
        <CountrySelect rows={rows} country={second} onChange={setOther} label="Second country" />
      </div>
      {Object.entries(metrics).map(([key, [title, format]]) => <div className="pair" key={key}>
        <small>{title}</small><b>{format(country[key])}</b><b>{format(second[key])}</b>
      </div>)}
      <p aria-live="polite">{country.net == null || second.net == null ? 'Net pay data unavailable for this comparison.' :
        'Monthly net difference of ' + money(Math.abs(country.net - second.net))}</p>
    </dialog>
  </>
}

export default App