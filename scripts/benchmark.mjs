const base = 'http://127.0.0.1:' + Number(process.argv[2])
for (const path of ['/api/search?q=Batman', '/api/catalog', '/api/library']) {
  const times = []
  for (let i = 0; i < 31; i++) {
    const start = performance.now()
    const r = await fetch(base + path)
    await r.arrayBuffer()
    if (!r.ok) throw Error(path + ' ' + r.status)
    if (i) times.push(performance.now() - start)
  }
  times.sort((a, b) => a - b)
  console.log(path, { p50: times[14], p95: times[28] })
}
const durations = []
const start = performance.now()
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let i = 0; i < 10; i++) {
      const since = performance.now()
      const result = await fetch(base + '/api/search?view=suggest&limit=5&q=zombie%20apocalypse')
      if (!result.ok || !(await result.json()).results.length) throw Error('Search load check failed')
      durations.push(performance.now() - since)
    }
  }),
)
const seconds = (performance.now() - start) / 1000
durations.sort((a, b) => a - b)
console.log('four clients', {
  count: durations.length,
  requestsPerSecond: durations.length / seconds,
  p95: durations[37],
})
