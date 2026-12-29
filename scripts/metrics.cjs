const { chromium } = require('@playwright/test')
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--disable-gpu', '--no-sandbox'],
  })
  try {
    const port = Number(process.argv[2]),
      label = process.argv[3] === 'before' ? 'before' : 'after',
      url = 'http://127.0.0.1:' + port
    for (const width of [1440, 390]) {
      const p = await b.newPage({
        viewport: { width, height: 900 },
        isMobile: width < 500,
        hasTouch: width < 500,
      })
      await p.route('**/*', (r) => (r.request().url().startsWith(url) ? r.continue() : r.abort()))
      await p.addInitScript(() => {
        window.cls = 0
        window.lcp = 0
        new PerformanceObserver((l) =>
          l.getEntries().forEach((e) => {
            if (!e.hadRecentInput) window.cls += e.value
          }),
        ).observe({ type: 'layout-shift', buffered: true })
        new PerformanceObserver((l) => (window.lcp = l.getEntries().at(-1).startTime)).observe({
          type: 'largest-contentful-paint',
          buffered: true,
        })
      })
      await p.goto(url, { timeout: 120000 })
      await p.waitForTimeout(2200)
      console.log(
        width,
        await p.evaluate(() => {
          let rs = performance.getEntriesByType('resource')
          let size = (re) => rs.filter((x) => re.test(x.name)).reduce((s, r) => s + r.transferSize, 0)
          return {
            load: performance.getEntriesByType('navigation')[0].loadEventEnd,
            lcp,
            cls,
            js: size(/\.js(\?|$)/),
            img: size(/webp|png|svg/),
            resources: rs.length,
            bytes: size(/./),
          }
        }),
      )
      await p.screenshot({ path: 'docs/evidence/' + label + width + '.jpg', quality: 85 })
      await p.evaluate(require('axe-core').source)
      console.log(
        await p.evaluate(async () =>
          (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((v) => [
            v.id,
            v.nodes.length,
            v.nodes[0].target[0],
            v.nodes[0].failureSummary,
          ]),
        ),
      )
      await p.close()
    }
  } finally {
    await b.close()
  }
})()
