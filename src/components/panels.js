import { scale } from '@pocroianu/blood-ui'
import { countries, money, percent, presets } from '../utils/explorer'

function clone(id) {
  return document.getElementById(id).content.firstElementChild.cloneNode(true)
}

export function createDetail(root, label, onChange, compare) {
  const card = clone('detail-template')
  const $ = (selector) => card.querySelector(selector)
  const select = $('select')
  select.setAttribute('aria-label', label)
  for (const row of countries(presets[0]))
    select.add(new Option(row.name + (row.net == null ? ' (no data)' : ''), row.name))
  select.onchange = () => onChange(select.value)
  const compareButton = $('.pui-card-footer button')
  if (compare) compareButton.onclick = compare
  else compareButton.remove()
  root.append(card)
  const legends = [...card.querySelectorAll('.pui-legend')]
  const bars = [...card.querySelectorAll('.pui-track-segment')]
  const chart = $('.pui-chart')
  let active = null
  function highlight(index) {
    active = index
    const current = legends[index]
    $('.pui-readout-name').textContent = current?.querySelector('.pui-legend-name').textContent ?? 'Total'
    $('.pui-readout-figures strong').textContent =
      current?.querySelector('strong').textContent ?? $('.pui-row-value').textContent
    $('.pui-readout-share').textContent = current?.querySelector('.pui-legend-share').textContent ?? '100%'
    legends.forEach((button, i) => {
      button.dataset.active = i === index
      button.setAttribute('aria-pressed', i === index)
      bars[i].style.opacity = index == null || i === index ? '1' : '0.4'
    })
  }
  chart.onmouseleave = () => highlight(null)
  legends.forEach((button, i) => {
    button.onfocus = button.onmouseenter = bars[i].onmouseenter = () => highlight(i)
    button.onblur = () => highlight(null)
    button.onclick = () => highlight(active === i ? null : i)
    button.onkeydown = (e) => {
      if (e.key === 'Escape') highlight(null)
    }
  })
  return ({ name, code, gross, net, keep, tax, source }, average) => {
    card.setAttribute('aria-label', name + ' breakdown')
    select.value = name
    $('.pui-badge').textContent = code
    $('.pui-card-content').hidden = net == null
    $('.pui-empty').hidden = net != null
    $('.pui-card-footer').hidden = !source && !compare
    $('a').hidden = !source
    if (source) $('a').href = source
    else $('a').removeAttribute('href')
    if (net == null) {
      $('.pui-empty strong').textContent = 'No salary data for ' + name
      return
    }
    const gap = Math.round(net - average)
    $('.net .pui-nums').textContent = money(net)
    $('.gap').textContent =
      gap === 0
        ? 'At the EU average'
        : money(Math.abs(gap)) + (gap > 0 ? ' above' : ' below') + ' the EU average'
    chart.setAttribute('aria-label', name + ' gross salary')
    $('.pui-row-value').textContent = money(gross)
    $('.pui-row-subtotal dd').textContent = percent(tax)
    const width = scale(Math.round(keep * 1000), 100000)
    legends.forEach((button, i) => {
      button.querySelector('strong').textContent = money(i ? gross - net : net)
      button.querySelector('.pui-legend-share').textContent = percent(
        i ? ((gross - net) / gross) * 100 : keep,
      )
      bars[i].style.flex = String(i ? 10000 - width : width)
    })
    highlight(active)
  }
}

export function createRankings(inspect) {
  const list = document.querySelector('#results')
  const buttons = new Map()
  return ({ rows, metric, query, euOnly, descending, selected }) => {
    const term = query.trim().toLowerCase()
    const filtered = rows.filter(
      (r) => (!euOnly || r.eu) && (r.name + ' ' + r.code).toLowerCase().includes(term),
    )
    filtered.sort((a, b) => {
      if (a[metric] == null || b[metric] == null) return Number(a[metric] == null) - Number(b[metric] == null)
      return (a[metric] - b[metric]) * (descending ? -1 : 1) || a.name.localeCompare(b.name)
    })
    list.nextElementSibling.hidden = filtered.length > 0
    list.replaceChildren(
      ...filtered.map((row, i) => {
        const { name, code, gross, net, tax, keep } = row
        let button = buttons.get(code)
        if (!button) {
          button = clone('rank-template')
          button.onclick = () => inspect(name)
          buttons.set(code, button)
        }
        button.setAttribute('aria-pressed', name === selected)
        const cells = button.children
        cells[0].textContent = row[metric] == null ? '\u2013' : i + 1
        cells[1].textContent = name
        cells[2].firstElementChild.style.transform = 'scaleX(' + (keep ?? 0) / 100 + ')'
        cells[3].textContent = money(gross)
        cells[4].textContent = money(net)
        cells[5].textContent = percent(tax)
        cells[6].textContent = percent(keep)
        return button
      }),
    )
  }
}
