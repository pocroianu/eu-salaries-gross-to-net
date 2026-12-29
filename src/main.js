import { snap, scale, switchControl } from '@pocroianu/blood-ui'
import '@pocroianu/blood-ui/styles.css'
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
    const card = document.createElement('div')
    card.className = 'pui-stat-card'
    card.innerHTML =
      '<div class="pui-stat-head"><span class="pui-stat-label"></span></div><strong class="pui-stat-value pui-nums"></strong><div class="pui-stat-context"></div>'
    card.querySelector('span').textContent = label
    const value = card.querySelector('strong')
    value.dataset.puiTone = i === 1 ? 'accent' : 'default'
    $('.pui-strip').append(card)
    return (text, context) => {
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

const tabs = all('[role=tab]')
function show(view) {
  if (view === 'compare' && state.selected === state.other)
    state.other = state.selected === 'France' ? 'Germany' : 'France'
  state.view = view
  for (const tab of tabs) {
    const active = tab.id === 'tab-' + view
    tab.tabIndex = active ? 0 : -1
    tab.setAttribute('aria-selected', active)
    tab.dataset.state = active ? 'active' : 'inactive'
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !active
    if (active) tab.prepend($('.pui-tab-indicator'))
  }
  render()
}
function roving(buttons, activate) {
  buttons.forEach((button, i) => {
    button.onclick = () => activate(button)
    button.onkeydown = (e) => {
      const index = {
        ArrowLeft: i - 1,
        ArrowRight: i + 1,
        ArrowUp: i - 1,
        ArrowDown: i + 1,
        Home: 0,
        End: buttons.length - 1,
      }[e.key]
      if (index == null) return
      e.preventDefault()
      const next = buttons.at(index % buttons.length)
      activate(next)
      next.focus()
    }
  })
}
roving(tabs, (b) => show(b.id.slice(4)))
const themes = all('.pui-theme-option')
function theme(mode) {
  $('.pui-root').dataset.theme = mode
  themes.forEach((button, i) => {
    const active = ['light', 'dark', 'system'][i] === mode
    button.setAttribute('aria-checked', active)
    button.dataset.active = active
    button.tabIndex = active ? 0 : -1
    if (active) button.prepend($('.pui-theme-pill'))
  })
}
const key = 'eu-salaries-theme'
let saved
try {
  saved = localStorage.getItem(key)
} catch {}
theme(['light', 'dark'].includes(saved) ? saved : 'system')
roving(themes, (button) => {
  const mode = button.textContent.trim().toLowerCase()
  theme(mode)
  try {
    localStorage.setItem(key, mode)
  } catch {}
})
for (const group of all('.pui-segments')) {
  group.onchange = ({ target }) => {
    for (const option of group.querySelectorAll('input')) option.parentElement.dataset.active = option.checked
    target.after(group.querySelector('.pui-segment-pill'))
    state[target.name] = target.value
    render()
  }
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
const hint = $('.pui-tip-trigger')
hint.onmouseenter = hint.onfocus = () => ($('#help').hidden = false)
hint.onmouseleave = hint.onblur = () => ($('#help').hidden = true)
hint.onkeydown = (e) => {
  if (e.key === 'Escape') $('#help').hidden = true
}
setSalary(2000)
