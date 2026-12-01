import { readFile } from 'node:fs/promises'

const snapshot = JSON.parse(
  await readFile(
    process.argv[2] || new URL('./results-2026-11-30.json', import.meta.url),
    'utf8',
  ),
)
const positive = snapshot.cases.filter((c) => !c.from)
for (const method of ['baseline', 'shortlist', 'replay']) {
  let hits = 0,
    shown = 0,
    first = 0
  for (const c of positive) {
    const top = c[method].slice(0, 3)
    const matches = top.filter((n) => {
      if (typeof c.grading[n]?.fit !== 'boolean')
        throw Error('Missing grade for ' + c.id + ' / ' + n)
      return c.grading[n].fit
    })
    hits += matches.length
    shown += top.length
    first += Number(!!c.grading[top[0]]?.fit)
  }
  console.log(method, {
    top1: first + '/' + positive.length,
    verifiedAmongDisplayed: hits + '/' + shown,
    verifiedAmongThreeSlots: hits + '/' + 3 * positive.length,
    negativeReturned: snapshot.cases.find((c) => c.id === 'no-match')[method]
      .length,
  })
}
