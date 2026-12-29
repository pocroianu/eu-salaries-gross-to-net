import assert from 'node:assert/strict'
import test from 'node:test'
import salaries from '../data/gross.json' with { type: 'json' }
import { countries, presets, money, percent } from './explorer.js'

test('all observed salaries and source links match the dataset', () => {
  assert.deepEqual(presets, [2000, 3500, 5000])
  for (const gross of presets) {
    const rows = countries(gross)
    assert.equal(rows.length, 30)
    assert.equal(rows.filter((row) => row.eu && row.net != null).length, 25)
    for (const [name, salary] of Object.entries(salaries)) {
      const row = rows.find((row) => row.name === name)
      assert.equal(row.net, salary[gross])
      assert.equal(row.source, salary.Source)
      assert.equal(row.keep, (salary[gross] / gross) * 100)
      assert.equal(row.tax, 100 - row.keep)
    }
  }
})

test('custom figures interpolate only between neighbouring scenarios', () => {
  for (const gross of [2750, 4250]) {
    for (const { name, net } of countries(gross)) {
      if (!salaries[name]) continue
      const midpoint = (salaries[name][gross - 750] + salaries[name][gross + 750]) / 2
      assert.ok(Math.abs(midpoint - net) < 1e-8, name)
    }
  }
})

test('Finland and Ireland remain unavailable at every salary', () => {
  for (const gross of [...presets, 2750, 4250]) {
    const missing = countries(gross).filter((row) => row.net == null)
    assert.deepEqual(
      missing.map((row) => row.name),
      ['Finland', 'Ireland'],
    )
    assert.ok(missing.every((row) => row.keep == null && row.tax == null))
  }
})

test('Blood matches the original interpolation at every supported whole euro amount', () => {
  let checked = 0
  for (let gross = 2000; gross <= 5000; gross++) {
    const lower = gross < 3500 ? 2000 : 3500
    for (const row of countries(gross)) {
      const salary = salaries[row.name]
      if (!salary) continue
      const low = salary[lower],
        high = salary[lower + 1500]
      const expected = salary[gross] ?? low + ((high - low) * (gross - lower)) / 1500
      assert.ok(Math.abs(row.net - expected) < 1e-8)
      assert.equal(money(row.net), money(expected))
      assert.equal(percent(row.keep), percent((expected / gross) * 100))
      assert.equal(percent(row.tax), percent(100 - (expected / gross) * 100))
      checked++
    }
  }
  assert.equal(checked, 84028)
})
