import {execFileSync} from 'node:child_process'
const git=(...args)=>execFileSync('git',args,{maxBuffer:12_000_000})
const checks=[
 /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
 /\b(?:sk-(?:or-v1-)?|gh[pousr]_|github_pat_)[a-zA-Z0-9_-]{24,}/,
 /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/,
 /(?:api[_-]?key|access[_-]?token|client[_-]?secret|password)\s*[:=]\s*["'`][\w.+\/-]{24,}/i,
 /(?:mongodb(?:\+srv)?|postgres(?:ql)?):\/\/[^\s:/]+:[^\s@]+@/
]
const files=git('ls-files','-z').toString().split('\0').filter(Boolean)
const flagged=[]
for(const f of files){
 if(/\.(webp|png|jpg|woff2?)$/i.test(f))continue
 const source=git('show',':'+f).toString()
 const text=f==='lib/firebase-config.ts'?source.replace(/apiKey:\s*['"]AIza[\w-]{35}['"]/,''):source
 if(checks.some(re=>re.test(text))||/(^|\/)\.env($|\.(?!example))|service.account.*\.json$|\.pem$/i.test(f))flagged.push(f)
}
if(flagged.length){console.error('Review possible credentials in',flagged);process.exitCode=1}
else console.log('No matching credentials in',files.length,'tracked files.')
