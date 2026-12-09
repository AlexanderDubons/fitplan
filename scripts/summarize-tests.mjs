// Сводка результатов Vitest (JSON reporter): node scripts/summarize-tests.mjs /tmp/fitplan-vitest.json
import { readFileSync } from 'node:fs'

const file = process.argv[2] ?? '/tmp/fitplan-vitest.json'
const r = JSON.parse(readFileSync(file, 'utf8'))
const msgs = {}
const failed = []
let passed = 0
for (const f of r.testResults) {
  for (const t of f.assertionResults ?? []) {
    if (t.status === 'failed') {
      failed.push(`${f.name.replace(/.*\/src\//, 'src/')}: ${t.title}`)
      const m = (t.failureMessages?.[0] ?? '').split('\n')[0].replace(/\d+/g, 'N')
      msgs[m] = (msgs[m] ?? 0) + 1
    } else if (t.status === 'passed') passed++
  }
}
console.log(`passed: ${passed}, failed: ${failed.length}`)
console.log('\nПо типам ошибок:')
for (const [m, c] of Object.entries(msgs).sort((a, b) => b[1] - a[1])) console.log(`  ${c}× ${m}`)
console.log('\nПровалившиеся (первые 40):')
for (const f of failed.slice(0, 40)) console.log('  ' + f)
