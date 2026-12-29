import { chromium, firefox, webkit } from 'playwright-core'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

const base = 'https://localhost/eu-salaries-gross-to-net/'
export async function withBrowser(test) {
  for (const name of (process.env.BROWSERS || 'chrome').split(',')) {
    await run(test, name)
  }
}

async function run(test, name) {
  const browser = await (name === 'chrome' ? chromium.launch({ channel: 'chrome' }) : { firefox, webkit }[name].launch())
  try {
    console.log(name, browser.version())
    await test(async (dir, options) => {
      const page = await browser.newPage(options)
      page.setDefaultTimeout(5000)
      await page.route('**/*', (route) => {
        const url = route.request().url()
        if (!url.startsWith(base)) return route.abort()
        const path = join(dir, url.slice(base.length) || 'index.html')
        return existsSync(path) ? route.fulfill({ path }) : route.abort()
      })
      await page.addInitScript(() => {
        const observer = new MutationObserver(() => {
          if (document.querySelector('path.region') && document.querySelectorAll('.marker').length === 30) {
            observer.disconnect()
            document.body.offsetHeight
            window.mapReady = performance.now()
          }
        })
        observer.observe(document, { subtree: true, childList: true })
      })
      await page.goto(base)
      await page.waitForFunction(() => window.mapReady)
      return page
    })
  } finally {
    await browser.close()
  }
}
