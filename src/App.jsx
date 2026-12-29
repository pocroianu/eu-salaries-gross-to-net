import { useRef, useState } from 'preact/compat'
import {
  AnimatedNumber, AppShell, Button, Footer, Header, MetricStrip, StatCard,
  Tabs, TabsContent, TabsList, TabsTrigger, ThemeToggle,
} from '@pocroianu/blood-ui/preact'
import SalaryInput from './components/SalaryInput'
import SalaryBreakdown from './components/SalaryBreakdown'
import EuropeanMap from './components/EuropeanMap'
import Rankings from './components/Rankings'
import Icon from './components/Icon'
import { countries, money, percent, presets } from './utils/explorer'
import './App.css'

function Stat({ label, value, context, format = money, tone }) {
  return <StatCard label={label} context={context} tone={tone}
    value={value == null ? '—' : <AnimatedNumber instant value={value} format={format} />} />
}

export default function App() {
  const [gross, setGross] = useState(2000)
  const [selected, setSelected] = useState('Germany')
  const [other, setOther] = useState('France')
  const method = useRef(null)
  const [view, setView] = useState('map')
  const [labels, setLabels] = useState('codes')
  const [filters, setFilters] = useState({ query: '', metric: 'net', descending: true, euOnly: false })
  const detail = useRef(null)
  const comparison = useRef(null)

  const rows = countries(gross)
  const eu = rows.filter(row => row.eu && row.net != null).sort((a, b) => a.tax - b.tax)
  const average = eu.reduce((sum, row) => sum + row.net, 0) / eu.length
  const country = rows.find(row => row.name === selected)
  const second = rows.find(row => row.name === other)

  function reveal(ref) {
    requestAnimationFrame(() => {
      ref.current?.focus({ preventScroll: true })
      ref.current?.scrollIntoView({ block: 'center' })
    })
  }

  function inspect(name) {
    setSelected(name)
    setView('map')
    if (view === 'rankings' || window.matchMedia('(max-width: 900px)').matches) reveal(detail)
  }

  function changeView(next) {
    if (next === 'compare' && other === selected) setOther(selected === 'France' ? 'Germany' : 'France')
    setView(next)
  }

  const header = <Header brand={<><img width="28" height="28" src={import.meta.env.BASE_URL + 'favicon.svg'} alt="" />EU Salaries</>}
    actions={<>
      <Button variant="ghost" size="sm" aria-label="Methodology" onClick={() => method.current.showModal()}>
        <Icon name="info" /><span className="method-label">Methodology</span>
      </Button>
      <ThemeToggle />
    </>} />
  const footer = <Footer>2025 salary scenarios for a single 30-year-old with no children living in the capital. Individual results may differ.</Footer>
  const common = { rows, average }

  return <AppShell header={header} footer={footer} className="pui-nums">
    <div className="pui-wrap workspace">
      <div className="intro">
        <div>
          <h1>Take-home pay across Europe</h1>
          <p>Compare what you keep after deductions on the same gross salary.</p>
        </div>
        <SalaryInput gross={gross} onChange={setGross} />
      </div>
      <MetricStrip>
        <Stat label="EU average net" value={average} context={eu.length + ' countries'} />
        <Stat label="Net pay" value={country.net} context={selected} tone="accent" />
        <Stat label="Effective tax rate" value={country.tax} context={selected} format={percent} />
        <Stat label="Lowest EU rate" value={eu[0].tax} context={eu[0].name} format={percent} />
        <Stat label="Highest EU rate" value={eu.at(-1).tax} context={eu.at(-1).name} format={percent} />
      </MetricStrip>
      <Tabs value={view} onValueChange={changeView}>
        <TabsList label="Explore salaries">
          <TabsTrigger value="map">Map</TabsTrigger>
          <TabsTrigger value="rankings">Rankings</TabsTrigger>
          <TabsTrigger value="compare">Compare</TabsTrigger>
        </TabsList>
        <TabsContent value="map" className="explorer">
          <EuropeanMap {...common} country={country} inspect={inspect} mode={labels} setMode={setLabels} />
          <div ref={detail} tabIndex={-1}>
            <SalaryBreakdown {...common} country={country} onChange={setSelected} label="Inspect country"
              compare={() => { changeView('compare'); reveal(comparison) }} />
          </div>
        </TabsContent>
        <TabsContent value="rankings">
          <Rankings {...{ rows, country, inspect, filters, setFilters }} />
        </TabsContent>
        <TabsContent value="compare">
          <h2 className="difference" ref={comparison} tabIndex={-1} aria-live="polite">
            {country.net == null || second.net == null ? 'Net pay data unavailable for this comparison' :
              'Monthly net difference of ' + money(Math.abs(country.net - second.net))}
          </h2>
          <div className="pair">
            <SalaryBreakdown {...common} country={country} onChange={setSelected} label="First country" />
            <SalaryBreakdown {...common} country={second} onChange={setOther} label="Second country" />
          </div>
        </TabsContent>
      </Tabs>
    </div>
    <dialog className="pui-dialog" ref={method} aria-labelledby="method-title">
      <div className="pui-dialog-head">
        <h2 className="pui-dialog-title" id="method-title">Methodology</h2>
        <Button size="icon" variant="ghost" aria-label="Close dialog" onClick={() => method.current.close()}><Icon name="close" /></Button>
      </div>
      <p>The 2025 scenarios use monthly gross salaries of {presets.map(money).join(', ')} for a single 30-year-old with no children living in the capital. Some exchange rates date from January 2024.</p>
      <p>Other salaries use linear interpolation between the nearest two net figures. Estimates may miss tax thresholds. Values are rounded for display.</p>
      <p>Take-home share is net pay divided by gross pay. The effective tax rate includes all deductions between gross and net.</p>
      <p>EU figures weight the 25 members with data equally. Ireland and Finland have no observations. Iceland, Switzerland and the UK appear for comparison only.</p>
      <p>Each country’s source link opens its calculator. Figures are illustrative.</p>
    </dialog>
  </AppShell>
}
