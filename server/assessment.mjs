// Plans and reports cross a model boundary. The browser only receives bounded,
// server-normalized dimensions and citations that belong to the current repository.
export function buildBrief(plan, question) {
  const clean = (s) => (typeof s === 'string' ? s.trim() : '')
  const criteria = []
  for (const item of Array.isArray(plan?.criteria) ? plan.criteria : []) {
    const label = clean(item?.label).slice(0, 80)
    if (!label || criteria.some((c) => c.label === label)) continue
    const value = clean(item.value).slice(0, 50)
    const field =
      ['language', 'license'].includes(item.field) && value
        ? item.field
        : 'content'
    criteria.push({
      label,
      kind: item.kind === 'inspect' ? 'inspect' : 'must',
      field,
      value: field === 'content' ? '' : value,
    })
    if (criteria.length === 4) break
  }
  const goal = clean(plan?.goal).slice(0, 200) || question
  if (!criteria.some((c) => c.kind === 'must'))
    criteria.unshift({ label: goal, kind: 'must', field: 'content', value: '' })
  return {
    goal,
    origin: clean(plan?.goal) ? 'model' : 'question',
    criteria: criteria.slice(0, 4).map((c, i) => ({ ...c, id: 'C' + (i + 1) })),
  }
}

export function assessRepo(repo, record, row, brief, locale = 'zh') {
  const checks = brief.criteria.map((c) => {
    let state = 'unknown',
      source = null,
      quote = '',
      note = ''
    if (c.field !== 'content') {
      const actual = repo[c.field]
      if (actual && actual !== 'NOASSERTION') {
        state = actual.toLowerCase() === c.value.toLowerCase() ? 'met' : 'miss'
        source = 'GitHub API'
        quote =
          (c.field === 'language' ? 'language' : 'license.spdx_id') +
          ' = ' +
          actual
        note =
          locale === 'en'
            ? `Requested ${c.value}. GitHub reports ${actual}.`
            : `要求 ${c.value}，仓库记录为 ${actual}。`
      }
    } else {
      const check = Array.isArray(row?.checks)
        ? row.checks.find((x) => x?.criterion === c.id)
        : null
      const passage = record.evidence.find((p) => p.id === check?.evidenceId)
      if (passage && ['met', 'miss'].includes(check.state)) {
        state = check.state
        source = passage.source
        quote = passage.quote
        note = typeof check.note === 'string' ? check.note.slice(0, 180) : ''
      }
    }
    return { criterion: c.id, state, source, quote, note }
  })
  const must = checks.filter(
    (check) =>
      brief.criteria.find((c) => c.id === check.criterion).kind === 'must',
  )
  const verdict = must.some((c) => c.state === 'miss')
    ? 'excluded'
    : must.every((c) => c.state === 'met')
      ? 'match'
      : 'review'
  return { checks, verdict }
}
