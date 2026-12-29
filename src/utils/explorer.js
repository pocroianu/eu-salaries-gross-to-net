import salaries from '../data/gross.json'

const codes = {
  Austria: 'AT', Belgium: 'BE', Bulgaria: 'BG', Croatia: 'HR', Cyprus: 'CY',
  'Czech Republic': 'CZ', Denmark: 'DK', Estonia: 'EE', Finland: 'FI',
  France: 'FR', Germany: 'DE', Greece: 'GR', Hungary: 'HU', Iceland: 'IS',
  Ireland: 'IE', Italy: 'IT', Latvia: 'LV', Lithuania: 'LT', Luxembourg: 'LU',
  Malta: 'MT', Netherlands: 'NL', Poland: 'PL', Portugal: 'PT', Romania: 'RO',
  Slovakia: 'SK', Slovenia: 'SI', Spain: 'ES', Sweden: 'SE', Switzerland: 'CH',
  'United Kingdom': 'GB',
}

const euro = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
export const money = value => value == null ? '—' : euro.format(value)
export const percent = value => value == null ? '—' : value.toFixed(1) + '%'

export function countries(gross) {
  return Object.entries(codes).map(([name, code]) => {
    const net = salaries[name]?.[gross]
    const keep = net == null ? null : net / gross * 100
    return {
      name, code, gross, net, keep, tax: keep == null ? null : 100 - keep,
      eu: !['CH', 'IS', 'GB'].includes(code), source: salaries[name]?.Source,
    }
  })
}

export const metrics = {
  net: ['Net pay', money], gross: ['Gross pay', money],
  tax: ['Effective tax rate', percent], keep: ['Take-home %', percent],
}