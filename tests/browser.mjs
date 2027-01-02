import { withBrowser } from './page.mjs'
import assert from 'node:assert/strict'
await withBrowser(async (open) => {
  const p = await open('dist')
  const click = (t) => p.getByText(t, { exact: true }).first().click()
  const text = (s) => p.locator(s).first().innerText()
  await p.waitForSelector('path.region')
  assert.equal(await p.locator('.canvas path[d="null"]').count(), 0)
  assert.equal(await p.locator('.marker').count(), 30)
  assert.equal(await text('.pui-stat-value'), '\u20ac1,514')
  await p.locator('.marker[aria-label^="Germany"]').hover()
  assert.match(await text('.tip'), /Germany/)
  await p.locator('.pui-tip-trigger').focus()
  await p.locator('#help').waitFor()
  await p.keyboard.press('Escape')
  await p.locator('#help').waitFor({ state: 'hidden' })
  await click('Dark')
  assert.equal(await p.locator('.pui-root').getAttribute('data-theme'), 'dark')
  await click('Methodology')
  await p.keyboard.press('Escape')
  await p.locator('input[type=range]').fill('4250')
  assert.equal(await p.locator('#salary').inputValue(), '4,250')
  await p.locator('#salary').fill('9000')
  await p.keyboard.press('Enter')
  assert.equal(await p.locator('#salary').inputValue(), '5,000')
  await click('3,500')
  assert.equal(await text('.pui-stat-value'), '\u20ac2,466')
  await p.locator('#salary').fill('2,750')
  await p.keyboard.press('Enter')
  assert.equal(await p.locator('input[type=range]').inputValue(), '2750')
  await p.locator('.atlas .pui-segment').last().click()
  assert.equal(await p.locator('.marker.amount').count(), 30)
  await p.locator('.marker[aria-label^="Belgium"]').press('Enter')
  assert.equal(await p.locator('#detail select').inputValue(), 'Belgium')
  await p.locator('#detail select').selectOption('Ireland')
  assert.match(await text('#detail'), /No salary data/)
  await click('Compare countries')
  assert.match(await text('.difference'), /unavailable/)
  await p.locator('.pair select').first().selectOption('Romania')
  assert.match(await text('.difference'), /434/)
  await click('Rankings')
  assert.equal(await p.locator('button.rank').count(), 30)
  await p.getByRole('switch').click()
  assert.equal(await p.locator('button.rank').count(), 27)
  await click('High to low')
  await p.locator('.tools .pui-segment').last().click()
  await p.locator('input[type=search]').fill('xyz')
  await p.locator('.rankings .pui-empty').waitFor()
  await p.locator('input[type=search]').fill('germany')
  await p.locator('button.rank').click()
  assert.equal(await p.locator('#detail select').inputValue(), 'Germany')
  await p.setViewportSize({ width: 390, height: 844 })
  for (const tab of ['Map', 'Compare', 'Rankings']) {
    await p.getByRole('tab', { name: tab, exact: true }).click()
    assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth), tab)
  }
  await p.getByRole('button', { name: /View Germany breakdown/ }).press('Enter')
  await p.waitForSelector('#detail select:focus')
  assert.equal(await p.locator('#detail select').inputValue(), 'Germany')
  await p.reload()
  assert.equal(await p.locator('.pui-root').getAttribute('data-theme'), 'dark')

  for (const width of [320, 390, 768, 1280]) {
    await p.setViewportSize({ width, height: 800 })
    await p.locator('.pui-tip-trigger').focus()
    const help = await p.locator('#help').boundingBox()
    assert.ok(help.x >= 0 && help.x + help.width <= width, 'Salary help must fit at ' + width)
    await p.keyboard.press('Escape')
    await p.locator('#salary').focus()
  }

  // Reads the engraving on the frame after a key press.
  const engraving = (page) =>
    page.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => {
            const panel = document.querySelector('.net')
            const { rotate } = getComputedStyle(panel, '::after')
            done({ rotate, expected: Number(panel.style.getPropertyValue('--pui-share')) * 60 })
          }),
        ),
    )
  for (const colorScheme of ['light', 'dark']) {
    const touch = await open('dist', { colorScheme, hasTouch: true, viewport: { width: 390, height: 844 } })
    await touch.locator('input[type=range]').focus()
    for (const key of ['End', 'Home']) {
      await touch.keyboard.press(key)
      const { rotate, expected } = await engraving(touch)
      assert.ok(expected > 0 && Math.abs(parseFloat(rotate) - expected) < 0.1, 'Engraving lags at ' + rotate)
    }
    const slice = touch.locator('#detail .pui-legend').last()
    for (const pressed of ['true', 'false']) {
      await slice.tap()
      assert.equal(await slice.getAttribute('aria-pressed'), pressed)
    }
    await touch.close()
  }
  const still = await open('dist', { reducedMotion: 'reduce' })
  assert.equal((await engraving(still)).rotate, 'none')
  console.log('PASS')
})
