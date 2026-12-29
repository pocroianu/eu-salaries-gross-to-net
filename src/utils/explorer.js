import { weighted } from '../../blood/core.js'
import salaries from '../data/gross.json' with { type: 'json' }

const codes = {
  Austria: 'AT',
  Belgium: 'BE',
  Bulgaria: 'BG',
  Croatia: 'HR',
  Cyprus: 'CY',
  'Czech Republic': 'CZ',
  Denmark: 'DK',
  Estonia: 'EE',
  Finland: 'FI',
  France: 'FR',
  Germany: 'DE',
  Greece: 'GR',
  Hungary: 'HU',
  Iceland: 'IS',
  Ireland: 'IE',
  Italy: 'IT',
  Latvia: 'LV',
  Lithuania: 'LT',
  Luxembourg: 'LU',
  Malta: 'MT',
  Netherlands: 'NL',
  Poland: 'PL',
  Portugal: 'PT',
  Romania: 'RO',
  Slovakia: 'SK',
  Slovenia: 'SI',
  Spain: 'ES',
  Sweden: 'SE',
  Switzerland: 'CH',
  'United Kingdom': 'GB',
}

const euro = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
export const money = (value) => (value == null ? '—' : euro.format(value))
export const percent = (value) => (value == null ? '—' : value.toFixed(1) + '%')

export const presets = [2000, 3500, 5000]

function netPay(salary, gross) {
  if (!salary || salary[gross] != null) return salary?.[gross]
  const upper = presets.find((value) => value > gross)
  const lower = presets[presets.indexOf(upper) - 1]
  if (salary[lower] == null || salary[upper] == null) return null
  // The Blood result is in cents times the 1,500-euro interval. Round only for display.
  return weighted(Math.round(salary[lower] * 100), Math.round(salary[upper] * 100), gross - lower) / 150000
}

export function countries(gross) {
  return Object.entries(codes).map(([name, code]) => {
    const net = netPay(salaries[name], gross)
    const keep = net == null ? null : (net / gross) * 100
    return {
      name,
      code,
      gross,
      net,
      keep,
      tax: keep == null ? null : 100 - keep,
      eu: !['CH', 'IS', 'GB'].includes(code),
      source: salaries[name]?.Source,
    }
  })
}
