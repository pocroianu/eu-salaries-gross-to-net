import { useEffect, useState } from 'preact/compat'
import { feature } from 'topojson-client'
import { geoAzimuthalEqualArea, geoGraticule10, geoPath, scaleLinear } from 'd3'
import { money, percent } from '../utils/explorer'
import { Card, CardAction, CardHeader, CardTitle, SegmentedControl } from '@pocroianu/blood-ui/preact'
import './EuropeanMap.css'

const geography = import.meta.env.BASE_URL + 'data/europe.topojson'
const path = geoPath(geoAzimuthalEqualArea().rotate([-12,-52,0]).translate([360,260]).scale(810))
const grid = path(geoGraticule10())
const scale = scaleLinear().domain([55, 95]).range([12, 100]).clamp(true)
const shade = share => 'color-mix(in oklab, var(--pui-series-0) ' + scale(share) + '%, var(--pui-paper))'
const ticks = [55, 65, 75, 85, 95]
// Projected label anchors and optional offsets for close neighbours.
const labels = {
  AT: [375, 322, -8, -4], BE: [294, 276, -37, 1], BG: [497, 378], HR: [405, 354, 10, 17],
  CY: [605, 465], CZ: [391, 291, -5, 0], DK: [344, 203], EE: [459, 156],
  FI: [453, 90], FR: [266, 335], DE: [346, 267], GR: [475, 431], HU: [431, 327],
  IS: [182, 38], IE: [192, 220, -17, 0], IT: [366, 398], LV: [459, 182],
  LT: [455, 205], LU: [306, 289, -8, 14], MT: [388, 486, 0, 15], NL: [305, 254, -14, -4],
  PL: [425, 255], PT: [144, 405, -21, 0], RO: [493, 336], SK: [431, 303, 11, -7],
  SI: [388, 343, -12, 5], ES: [201, 410], SE: [388, 115], CH: [324, 333, -3, 8], GB: [238, 219],
}

export default function EuropeanMap({ rows, country, average, inspect, mode, setMode }) {
  const [compact, setCompact] = useState(false)
  useEffect(() => {
    const media = window.matchMedia('(max-width: 640px)')
    const update = () => setCompact(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  const [geographies, setGeographies] = useState([])
  useEffect(() => {
    const controller = new AbortController()
    fetch(geography, { signal: controller.signal })
      .then(response => response.json())
      .then(data => setGeographies(feature(data, data.objects.europe).features.map(geo => ({
        properties: geo.properties, svgPath: path(geo),
      }))))
      .catch(error => { if (!controller.signal.aborted) console.error(error) })
    return () => controller.abort()
  }, [])
  const amounts = mode === 'amounts'
  const [tip, setTip] = useState(null)
  const byName = Object.fromEntries(rows.map(row => [row.name, row]))
  const hovered = byName[tip?.name]
  const diff = hovered?.keep - average / country.gross * 100

  function interactions(row) {
    return {
      onClick: () => { setTip(null); inspect(row.name) },
      onPointerMove: e => {
        if (e.pointerType !== 'touch') setTip({ name: row.name, x: e.clientX, y: e.clientY })
      },
      onPointerLeave: () => setTip(null),
    }
  }

  return <Card className="atlas" aria-label="Interactive map">
    <CardHeader>
      <CardTitle>Take-home share</CardTitle>
      <CardAction>
        <SegmentedControl label="Map labels" value={mode} onChange={setMode}
          options={[{ value: 'codes', label: 'Codes' }, { value: 'amounts', label: 'Net pay' }]} />
      </CardAction>
    </CardHeader>
    <div className="canvas">
      <svg viewBox={compact ? "90 0 550 520" : "0 0 720 520"} aria-label="European countries by take-home share">
        <path d={grid} fill="none" stroke="var(--grid)" strokeWidth={0.7} />
            {geographies.map(geo => {
              const row = byName[geo.properties.NAME]
              return <path key={geo.properties.NAME} d={geo.svgPath} className={row ? 'region' : ''}
                fill={row?.keep == null ? 'var(--land)' : shade(row.keep)}
                stroke="var(--sea)" strokeWidth={1.2}
                {...(row && interactions(row))} />
            })}
            {[country, hovered].map((row, i) => row && <path key={i} pointerEvents="none"
              d={geographies.find(g => g.properties.NAME === row.name)?.svgPath}
              fill="none" stroke={i ? 'var(--pui-warning)' : 'var(--pui-ink)'} strokeWidth={i ? 2 : 3} />)}

        {rows.map(row => {
          const [x, y, dx = 0, dy = 0] = labels[row.code]
          const active = row === country || row === hovered
          const offset = amounts || ['LU', 'MT', 'BE', 'HR', 'SI'].includes(row.code)
          const width = amounts ? 52 : 26
          return <g key={row.code} transform={`translate(${x},${y})`} className={amounts ? "marker amount" : "marker"}
            role="button" tabIndex={0} aria-pressed={row === country}
            aria-label={row.name + (row.net == null ? ', no data' : ', net ' + money(row.net) + ', take-home ' + percent(row.keep) + ', tax ' + percent(row.tax))}
            onKeyDown={e => {
              if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inspect(row.name) }
            }}
            {...interactions(row)}>
            {offset && <line x2={dx} y2={dy} stroke="var(--pui-ink)" strokeWidth="1" />}
            <g transform={offset ? `translate(${dx},${dy})` : undefined}>
              <rect x={-width / 2} y="-10" width={width} height="20" rx="5"
                fill={active ? 'var(--pui-ink)' : 'var(--pui-paper)'} fillOpacity={active || amounts || offset ? 1 : 0.84} />
              <text textAnchor="middle" y="4" fill={active ? 'var(--pui-paper)' : 'var(--pui-ink)'}>
                {amounts ? money(row.net) : row.code}
              </text>
            </g>
          </g>
        })}
      </svg>
    </div>
    <div className="legend">
      <div><div className="gradient" style={{ background: 'linear-gradient(90deg,' + ticks.map(shade).join(',') + ')' }} />
        <div className="ticks">{ticks.map(n => <span key={n}>{n}%</span>)}</div>
      </div>
      <span><i />No data</span>
    </div>
    {hovered && <div className="tip" style={{
      left: Math.max(8, Math.min(tip.x + 14, window.innerWidth - 232)),
      top: tip.y > window.innerHeight - 208 ? Math.max(8, tip.y - 202) : tip.y + 14,
    }}>
      <strong>{hovered.name}</strong>
      {hovered.net == null ? <p>No data available</p> : <>
        <div>Gross pay<b>{money(hovered.gross)}</b></div>
        <div>Net pay<b>{money(hovered.net)}</b></div>
        <div>Effective tax rate<b>{percent(hovered.tax)}</b></div>
        <div>Take-home<b>{percent(hovered.keep)}</b></div>
        <small>{diff > 0 ? '+' : ''}{diff.toFixed(1)} pp vs. EU average</small>
      </>}
    </div>}
  </Card>
}
