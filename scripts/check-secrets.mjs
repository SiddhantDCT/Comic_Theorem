import { execFileSync } from 'node:child_process'
const git = (...args) => execFileSync('git', args, { maxBuffer: 12_000_000 })
const checks = [
  /\bAIza[\w-]{35}\b/,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /\b(?:sk-(?:or-v1-)?|gh[pousr]_|github_pat_)[a-zA-Z0-9_-]{24,}/,
  /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/,
  /(?:api[_-]?key|cron[_-]?secret|access[_-]?token|client[_-]?secret|password)\s*[:=]\s*["'`][\w.+\/-]{24,}/i,
  /(?:mongodb(?:\+srv)?|postgres(?:ql)?):\/\/[^\s:/]+:[^\s@]+@/,
]
const files = git('ls-files', '-z').toString().split('\0').filter(Boolean)
const sources = files.filter((f) => !/\.(webp|png|jpg|woff2?)$/i.test(f))
if (sources.some((f) => /[\r\n]/.test(f))) throw Error('Invalid tracked filename')
const content = execFileSync('git', ['cat-file', '--batch'], {
  input: sources.map((f) => ':' + f + '\n').join(''),
  maxBuffer: 32_000_000,
})
let pos = 0
const flagged = []
for (const f of sources) {
  const start = content.indexOf(10, pos) + 1
  const header = content.toString('ascii', pos, start - 1).split(' ')
  const length = Number(header[2])
  if (header[1] !== 'blob' || !Number.isSafeInteger(length)) throw Error('Cannot scan ' + f)
  const source = content.toString('utf8', start, start + length)
  pos = start + length + 1
  const text = f === 'lib/firebase-config.ts' ? source.replace(/apiKey:\s*['"]AIza[\w-]{35}['"]/, '') : source
  if (
    checks.some((re) => re.test(text)) ||
    /(^|\/)\.env($|\.(?!example))|service.?account.*\.json$|\.(pem|p12|key)$/i.test(f)
  )
    flagged.push(f)
}
if (flagged.length) {
  console.error('Review possible credentials in', flagged)
  process.exitCode = 1
} else console.log('No matching credentials in', files.length, 'tracked files.')
