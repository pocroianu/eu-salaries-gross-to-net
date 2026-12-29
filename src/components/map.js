import { feature } from 'topojson-client'
import { geoAzimuthalEqualArea, geoGraticule10, geoPath } from 'd3'
import { money, percent } from '../utils/explorer'
import './EuropeanMap.css'

const shade = (share) =>
  'color-mix(in oklab, var(--pui-series-0) ' +
  Math.max(12, Math.min(100, 12 + (share - 55) * 2.2)) +
  '%, var(--pui-paper))'
// Projected label anchors and optional offsets for close neighbours.
const labels = {
  AT: [375, 322, -8, -4],
  BE: [294, 276, -37, 1],
  BG: [497, 378],
  HR: [405, 354, 10, 17],
  CY: [605, 465],
  CZ: [391, 291, -5, 0],
  DK: [344, 203],
  EE: [459, 156],
  FI: [453, 90],
  FR: [266, 335],
  DE: [346, 267],
  GR: [475, 431],
  HU: [431, 327],
  IS: [182, 38],
  IE: [192, 220, -17, 0],
  IT: [366, 398],
  LV: [459, 182],
  LT: [455, 205],
  LU: [306, 289, -8, 14],
  MT: [388, 486, 0, 15],
  NL: [305, 254, -14, -4],
  PL: [425, 255],
  PT: [144, 405, -21, 0],
  RO: [493, 336],
  SK: [431, 303, 11, -7],
  SI: [388, 343, -12, 5],
  ES: [201, 410],
  SE: [388, 115],
  CH: [324, 333, -3, 8],
  GB: [238, 219],
}

function svg(parent, tag, attributes = {}) {
  const child = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [key, value] of Object.entries(attributes)) child.setAttribute(key, value)
  parent.append(child)
  return child
}

export function createMap(inspect) {
  const canvas = document.querySelector('.canvas')
  const root = canvas.querySelector('svg')
  const narrow = matchMedia('(max-width:640px)')
  const resize = () => root.setAttribute('viewBox', narrow.matches ? '90 0 550 520' : '0 0 720 520')
  resize()
  narrow.addEventListener('change', resize)
  const path = geoPath(geoAzimuthalEqualArea().rotate([-12, -52, 0]).translate([360, 260]).scale(810))
  svg(root, 'path', { d: path(geoGraticule10()), fill: 'none', stroke: 'var(--grid)', 'stroke-width': 0.7 })
  const land = svg(root, 'g', { stroke: 'var(--sea)', 'stroke-width': 1.2, fill: 'var(--land)' })
  const outline = (color) =>
    svg(root, 'path', { 'pointer-events': 'none', stroke: color, fill: 'none', 'stroke-width': 2 })
  const selected = outline('var(--pui-ink)'),
    hovered = outline('var(--pui-warning)')
  document.querySelector('.gradient').style.background =
    'linear-gradient(90deg,' + [55, 65, 75, 85, 95].map(shade).join(',') + ')'
  const tip = document.createElement('div')
  tip.className = 'tip'
  tip.hidden = true
  tip.innerHTML =
    '<strong></strong><p>No data available</p><section><div>Gross pay<b></b></div><div>Net pay<b></b></div><div>Effective tax rate<b></b></div><div>Take-home<b></b></div><small></small></section>'
  canvas.after(tip)
  let rows, average, mode
  const regions = new Map(),
    markers = new Map()
  function hide() {
    tip.hidden = true
    hovered.removeAttribute('d')
    root.querySelector('.hovered')?.classList.remove('hovered')
  }
  function bind(el, name) {
    el.onclick = () => {
      hide()
      inspect(name)
    }
    el.onpointerleave = hide
    el.onpointermove = (e) => {
      if (e.pointerType === 'touch') return
      if (tip.hidden) {
        const row = rows.get(name)
        markers.get(name).group.classList.add('hovered')
        hovered.setAttribute('d', regions.get(name)?.getAttribute('d') ?? '')
        tip.querySelector('strong').textContent = name
        tip.querySelector('p').hidden = row.net != null
        tip.querySelector('section').hidden = row.net == null
        if (row.net != null) {
          const diff = row.keep - (average / row.gross) * 100
          const values = [money(row.gross), money(row.net), percent(row.tax), percent(row.keep)]
          tip.querySelectorAll('b').forEach((el, i) => (el.textContent = values[i]))
          tip.querySelector('small').textContent =
            (diff > 0 ? '+' : '') + diff.toFixed(1) + ' pp vs. EU average'
        }
        tip.hidden = false
      }
      tip.style.left = Math.max(8, Math.min(e.clientX + 14, window.innerWidth - 232)) + 'px'
      tip.style.top =
        (e.clientY > window.innerHeight - 208 ? Math.max(8, e.clientY - 202) : e.clientY + 14) + 'px'
    }
  }
  function marker({ code, name }) {
    const [x, y, dx = 0, dy = 0] = labels[code]
    const group = svg(root, 'g', {
      transform: 'translate(' + x + ',' + y + ')',
      class: 'marker',
      role: 'button',
      tabindex: 0,
    })
    bind(group, name)
    group.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        hide()
        inspect(name)
      }
    }
    const line = svg(group, 'line', { x2: dx, y2: dy, stroke: 'var(--pui-ink)' })
    const badge = svg(group, 'g')
    const rect = svg(badge, 'rect', { y: -10, height: 20, rx: 5 })
    const text = svg(badge, 'text', { 'text-anchor': 'middle', y: 4 })
    return {
      group,
      text,
      layout(amounts) {
        const offset = amounts || ['LU', 'MT', 'BE', 'HR', 'SI'].includes(code)
        group.classList.toggle('amount', amounts)
        line.style.display = offset ? '' : 'none'
        badge.setAttribute('transform', offset ? 'translate(' + dx + ',' + dy + ')' : 'translate(0)')
        rect.setAttribute('x', amounts ? -26 : -13)
        rect.setAttribute('width', amounts ? 52 : 26)
        rect.setAttribute('fill-opacity', offset ? 1 : 0.84)
      },
    }
  }
  function paint() {
    for (const [name, region] of regions) {
      const { keep } = rows.get(name)
      region.setAttribute('fill', keep == null ? 'var(--land)' : shade(keep))
    }
    selected.setAttribute('d', regions.get(current)?.getAttribute('d') ?? '')
  }
  let current
  async function load() {
    const response = await fetch(import.meta.env.BASE_URL + 'data/europe.topojson')
    if (!response.ok) throw Error('Map unavailable')
    const data = await response.json()
    for (const geo of feature(data, data.objects.europe).features) {
      const name = geo.properties.NAME
      // Tiny polygons such as Vatican City can collapse during quantization.
      const d = path(geo)
      if (!d) continue
      const region = svg(land, 'path', { d })
      if (rows.has(name)) {
        region.classList.add('region')
        bind(region, name)
        regions.set(name, region)
      }
    }
    paint()
  }
  return (state) => {
    hide()
    current = state.selected
    rows = new Map(state.rows.map((row) => [row.name, row]))
    average = state.average
    if (!markers.size) {
      for (const row of state.rows) markers.set(row.name, marker(row))
      load().catch(() => {
        const warning = document.createElement('p')
        warning.textContent = 'Map outlines unavailable. Select a country using the labels or list.'
        canvas.prepend(warning)
      })
    }
    const amounts = state.labels === 'amounts'
    for (const row of state.rows) {
      const { group, text, layout } = markers.get(row.name)
      if (mode !== state.labels) layout(amounts)
      group.setAttribute('aria-pressed', row.name === current)
      group.setAttribute(
        'aria-label',
        row.name +
          (row.net == null
            ? ', no data'
            : ', net ' + money(row.net) + ', take-home ' + percent(row.keep) + ', tax ' + percent(row.tax)),
      )
      if (amounts || mode !== state.labels) text.textContent = amounts ? money(row.net) : row.code
    }
    mode = state.labels
    paint()
  }
}
