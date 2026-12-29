import { withBrowser } from './page.mjs'
import { readFileSync, readdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const dirs = process.argv.slice(2)
if (!dirs.length) dirs.push('dist')
const samples = dirs.map(() => ({ ready: [], update: [] }))
const median = (values) => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)]
await withBrowser(async (open) => {
  for (let round = 0; round <= 11; round++)
    for (let j = 0; j < dirs.length; j++) {
      const i = (round + j) % dirs.length
      const p = await open(dirs[i])
      const result = await p.evaluate(async () => {
        const range = document.querySelector('input[type=range]')
        async function run(n) {
          const start = performance.now()
          for (let k = 0; k < n; k++) {
            range.value = 2000 + ((k * 73) % 3001)
            range.dispatchEvent(new Event('input', { bubbles: true }))
            await Promise.resolve()
            document.body.offsetHeight
          }
          return (performance.now() - start) / n
        }
        await run(10)
        const update = await run(60)
        return {
          ready: window.mapReady,
          update,
          salary: document.querySelector('.pui-input-box input').value,
        }
      })
      assert.equal(result.salary.replace(/,/g, ''), String(2000 + ((59 * 73) % 3001)))
      if (round) {
        samples[i].ready.push(result.ready)
        samples[i].update.push(result.update)
      }
      await p.close()
    }
})
dirs.forEach((dir, i) => {
  const bytes = (file) => gzipSync(readFileSync(join(dir, file))).length
  const assets = readdirSync(join(dir, 'assets')).filter((f) => /\.(css|js)$/.test(f))
  const size = (ext) => assets.filter((f) => f.endsWith(ext)).reduce((n, f) => n + bytes('assets/' + f), 0)
  console.log(dir, {
    js: size('.js'),
    htmlCSSJS: bytes('index.html') + size('.js') + size('.css'),
    map: bytes('data/europe.topojson'),
    readyMs: median(samples[i].ready),
    updateMs: median(samples[i].update),
  })
})
