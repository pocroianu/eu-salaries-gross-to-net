import { snap, scale, switchControl } from '@pocroianu/blood-ui'
import { bindSegments, bindTabs, bindTheme, bindTooltip } from '@pocroianu/ui/dom'
import '@pocroianu/ui/styles.css'
import '@pocroianu/blood-ui/controls.css'
import './index.css'
import './App.css'
import { countries, money, percent, presets } from './utils/explorer'
import { createMap } from './components/map'
import { createDetail, createRankings } from './components/panels'

const $ = (selector) => document.querySelector(selector)
const all = (selector) => Array.from(document.querySelectorAll(selector))
const state = {
  selected: 'Germany',
  other: 'France',
  view: 'map',
  labels: 'codes',
  query: '',
  metric: 'net',
  descending: true,
  euOnly: false,
}
const map = createMap(inspect)
const ranking = createRankings(inspect)
const detail = createDetail($('#detail'), 'Inspect country', select, () => {
  show('compare')
  reveal($('.difference'))
})
const first = createDetail($('.pair'), 'First country', select)
const second = createDetail($('.pair'), 'Second country', (name) => {
  state.other = name
  render()
})
function select(name) {
  state.selected = name
  render()
}
function reveal(element) {
  requestAnimationFrame(() => {
    element.focus({ preventScroll: true })
    element.scrollIntoView({ block: 'center' })
  })
}
function inspect(name) {
  const scroll = state.view === 'rankings' || matchMedia('(max-width:900px)').matches
  state.selected = name
  show('map')
  if (scroll) reveal($('#detail'))
}

const stats = ['EU average net', 'Net pay', 'Effective tax rate', 'Lowest EU rate', 'Highest EU rate'].map(
  (label, i) => {
    const shortcut = i === 1
    const card = document.createElement(shortcut ? 'button' : 'div')
    if (shortcut) {
      card.type = 'button'
      card.onclick = () => {
        show('map')
        reveal($('#detail select'))
      }
    }
    card.className = 'pui-stat-card'
    card.innerHTML =
      '<span class="pui-stat-head"><span class="pui-stat-label"></span></span><strong class="pui-stat-value pui-nums"></strong><span class="pui-stat-context"></span>'
    card.querySelector('.pui-stat-label').textContent = label
    const value = card.querySelector('strong')
    value.dataset.puiTone = shortcut ? 'accent' : 'default'
    $('.pui-strip').append(card)
    return (text, context) => {
      if (shortcut) card.setAttribute('aria-label', 'View ' + context + ' breakdown, net pay ' + text)
      value.textContent = text
      card.lastChild.textContent = context
    }
  },
)
function render() {
  const { rows, selected, other, average, eu, view } = state
  const country = rows.find((r) => r.name === selected)
  stats[0](money(average), eu.length + ' countries')
  stats[1](money(country.net), selected)
  stats[2](percent(country.tax), selected)
  stats[3](percent(eu[0].tax), eu[0].name)
  stats[4](percent(eu.at(-1).tax), eu.at(-1).name)
  if (view === 'map') {
    map(state)
    detail(country, average)
  } else if (view === 'compare') {
    const right = rows.find((r) => r.name === other)
    $('.difference').textContent =
      country.net == null || right.net == null
        ? 'Net pay data unavailable for this comparison'
        : 'Monthly net difference of ' + money(Math.abs(country.net - right.net))
    first(country, average)
    second(right, average)
  } else ranking(state)
}

const salary = $('#salary'),
  range = $('input[type=range]'),
  chips = all('.pui-chip')
function setSalary(raw) {
  // Blood UI snaps integer thousandths to the nearest whole euro.
  const value = Number.isFinite(raw)
    ? snap(Math.round(Math.min(5000, Math.max(2000, raw)) * 1000), 5000000, 1000) / 1000
    : state.gross
  salary.value = value.toLocaleString('en-IE')
  if (value === state.gross) return
  state.gross = value
  state.rows = countries(value)
  state.eu = state.rows.filter((r) => r.eu && r.net != null).sort((a, b) => a.tax - b.tax)
  state.average = state.eu.reduce((sum, r) => sum + r.net, 0) / state.eu.length
  range.value = value
  range.setAttribute('aria-valuetext', money(value))
  range.parentElement.style.setProperty('--pui-progress', scale(value - 2000, 3000) / 100 + '%')
  $('#estimate').textContent = presets.includes(value) ? '2025 data' : 'Estimate'
  chips.forEach((b, i) => b.setAttribute('aria-pressed', presets[i] === value))
  render()
}
chips.forEach((button, i) => (button.onclick = () => setSalary(presets[i])))
range.oninput = () => setSalary(range.valueAsNumber)
salary.onfocus = () => {
  salary.value = state.gross
  salary.select()
}
salary.onkeydown = (e) => {
  if (e.key === 'Escape') {
    salary.value = state.gross
    salary.select()
  }
  if (e.key === 'Enter') salary.blur()
}
salary.onblur = () => {
  const raw = salary.value.replace(/[,\s\u20ac]/g, '')
  setSalary(raw ? Number(raw) : state.gross)
}

const tabs = bindTabs($('[role=tablist]'), (id) => show(id.slice(4)))
function show(view) {
  if (view === 'compare' && state.selected === state.other)
    state.other = state.selected === 'France' ? 'Germany' : 'France'
  state.view = view
  tabs.select('tab-' + view)
  render()
}
bindTheme($('.pui-root'), { storageKey: 'eu-salaries-theme' })
for (const group of all('.pui-segments')) {
  bindSegments(group, (value, input) => {
    state[input.name] = value
    render()
  })
}
$('.search input').oninput = (e) => {
  state.query = e.target.value
  ranking(state)
}
switchControl($('#eu-only'), (value) => {
  state.euOnly = value
  ranking(state)
})
$('.tools .pui-btn').onclick = (e) => {
  state.descending = !state.descending
  e.currentTarget.querySelector('span').textContent = state.descending ? 'High to low' : 'Low to high'
  ranking(state)
}
$('.pui-header-actions button').onclick = () => $('dialog').showModal()
$('dialog button').onclick = () => $('dialog').close()
bindTooltip($('.pui-tip-trigger'), $('#help'))
setSalary(2000)
