import test from 'node:test'
import assert from 'node:assert/strict'
import {
  basicQueries,
  fuse,
  research,
  validateInsights,
  indexEvidence,
  readmePassages,
} from './research.mjs'

const raw = {
  full_name: 'example/atlas',
  description: 'An offline knowledge base for teams.',
  stargazers_count: 24,
  language: 'Rust',
  topics: [],
  private: false,
}
const readme = 'Atlas stores documents on your own server.'
const signal = new AbortController().signal
const github = async (path) =>
  path.includes('/readme')
    ? readme
    : path.startsWith('/search')
      ? { items: [raw] }
      : raw

test('basic bilingual search combines topic and explicit language', () => {
  assert.match(
    basicQueries('用 Rust 写的终端工具')[0],
    /terminal language:Rust/,
  )
  assert.deepEqual(basicQueries('find a vector database'), ['vector database'])
})
test('rank fusion rewards matches across queries and excludes private or archived candidates', () => {
  const other = { ...raw, full_name: 'other/tool', stargazers_count: 9000 }
  const ranked = fuse([
    [other, raw, { ...raw, full_name: 'p/p', private: true }],
    [raw, { ...raw, full_name: 'a/a', archived: true }],
  ])
  assert.deepEqual(
    ranked.map((r) => r.full_name),
    ['example/atlas', 'other/tool'],
  )
})
test('citations resolve to the selected original passage of the same repository', () => {
  const records = indexEvidence([
    { name: raw.full_name, description: raw.description, readme },
    {
      name: 'other/tool',
      description: 'Another description entirely',
      readme: '',
    },
  ])
  const check = (id) =>
    validateInsights(
      { items: [{ name: raw.full_name, evidenceId: id, reason: '可自托管' }] },
      records,
    )
  assert.equal(check('S2').get(raw.full_name).quote, readme)
  assert.equal(check('S1').get(raw.full_name).source, 'Description')
  assert.equal(check(records[1].evidence[0].id).size, 0)
  assert.equal(check('invented').size, 0)
})
test('summary only survives when all references have checked evidence', async () => {
  const model = async () => ({
    conclusion: { text: '可自托管', sources: ['made/up'] },
    items: [{ name: raw.full_name, evidenceId: 'S2', reason: '可自托管' }],
  })
  const result = await research(
    {
      question: '有自托管方案吗？',
      scope: [raw.full_name],
      context: ['团队知识库'],
    },
    () => {},
    signal,
    { model, github },
  )
  assert.equal(result.mode, 'ai')
  assert.equal(result.conclusion, null)
  assert.deepEqual(result.context, ['团队知识库'])
})
test('follow-up keeps the supplied candidates and skips discovery queries', async () => {
  const paths = [],
    stages = []
  const result = await research(
    { question: '许可证？', scope: [raw.full_name], context: ['知识库'] },
    (e) => stages.push(e.stage),
    signal,
    {
      model: null,
      github: async (path) => {
        paths.push(path)
        return github(path)
      },
    },
  )
  assert.deepEqual(paths, [
    '/repos/example/atlas',
    '/repos/example/atlas/readme',
  ])
  assert.deepEqual(stages, ['search', 'read', 'source'])
  assert.equal(result.repos[0].excerpt, readme)
  assert.equal(result.mode, 'sources')
})
test('one failed keyword and an unavailable model preserve available evidence', async () => {
  const model = async (instruction) => {
    if (instruction.startsWith('Plan')) return { queries: ['works', 'fails'] }
    throw Error()
  }
  const api = async (path) => {
    if (path.includes('fails')) throw Error()
    return github(path)
  }
  const result = await research(
    { question: 'knowledge base' },
    () => {},
    signal,
    { github: api, model },
  )
  assert.equal(result.repos.length, 1)
  assert.equal(result.warnings.length, 2)
  assert.equal(result.mode, 'sources')
})
test('no matches finish normally, total upstream failure stays retryable', async () => {
  assert.deepEqual(
    (
      await research({ question: 'an uncommon query' }, () => {}, signal, {
        github: async () => ({ items: [] }),
        model: null,
      })
    ).repos,
    [],
  )
  await assert.rejects(
    research({ question: 'query' }, () => {}, signal, {
      github: async () => {
        throw Error()
      },
      model: null,
    }),
    /GitHub/,
  )
})

test('README evidence reaches relevant later sections and retains actual installation commands', () => {
  const filler = Array.from(
    { length: 22 },
    (_, i) => 'Here is background information number ' + i + '.',
  ).join('\n\n')
  const brief = { goal: '比较安装方式', criteria: [] }
  const picked = readmePassages(
    'Installation • How to use • Troubleshooting\n' +
      filler +
      '\n## Installation\napt install fd-find',
    brief,
  )
  assert.ok(picked.includes('apt install fd-find'))
  assert.ok(!picked.includes('Troubleshooting'))
})

test('matrix criteria bind to the current repo and distinguish missing evidence, a hard mismatch and a preference', async () => {
  const peer = { ...raw, full_name: 'example/peer', language: 'Go' }
  const undecided = { ...raw, full_name: 'example/unknown' }
  const model = async (_instruction, data, _signal, format) => {
    if (format === 'plan')
      return {
        goal: '找 Rust 知识库',
        queries: ['knowledge base', 'rust wiki'],
        criteria: [
          { label: '知识库', kind: 'must' },
          {
            label: 'Rust 实现',
            kind: 'must',
            field: 'language',
            value: 'Rust',
          },
          { label: '安装方式', kind: 'inspect' },
        ],
      }
    const [first, second, third] = data.repos
    return {
      conclusion: { text: '均符合', sources: [first.name, second.name] },
      items: [first, second, third].map((r) => ({
        name: r.name,
        reason: '核查',
        evidenceId: r.evidence[0].id,
        checks: [
          { criterion: 'C1', state: 'met', evidenceId: first.evidence[0].id },
          { criterion: 'C2', state: 'met', evidenceId: r.evidence[0].id },
          { criterion: 'C3', state: 'miss', evidenceId: r.evidence[0].id },
        ],
      })),
    }
  }
  const events = []
  const result = await research(
    { question: '找 Rust 知识库' },
    (e) => events.push(e),
    signal,
    {
      github: async (path) =>
        path.includes('/readme') ? readme : { items: [raw, peer, undecided] },
      model,
    },
  )
  assert.deepEqual(
    result.repos.map((r) => r.name),
    [raw.full_name],
  )
  assert.deepEqual(
    result.screened.map((r) => r.verdict),
    ['excluded', 'review'],
  )
  assert.deepEqual(
    result.screened[0].checks.map((c) => c.state),
    ['unknown', 'miss', 'miss'],
  )
  assert.equal(result.screened[1].checks[0].quote, '')
  assert.equal(result.conclusion, null)
  assert.deepEqual(
    result.discovery.branches.map((b) => b.count),
    [3, 3],
  )
  assert.equal(result.discovery.unique, 3)
  assert.equal(events.filter((e) => e.stage === 'source').length, 3)
})

test('a search uses the selected output language even when the question is in another language', async () => {
  const prompts = []
  const events = []
  const result = await research(
    { question: '用 Rust 编写吗？', scope: [raw.full_name], locale: 'en' },
    (e) => events.push(e),
    signal,
    {
      github,
      model: async (prompt, data, _, format) => {
        prompts.push(prompt)
        if (format === 'plan')
          return {
            goal: 'Verify the primary language',
            criteria: [
              {
                label: 'Written in Rust',
                kind: 'must',
                field: 'language',
                value: 'Rust',
              },
            ],
          }
        return {
          items: [
            {
              name: raw.full_name,
              reason: 'Written in Rust',
              evidenceId: data.repos[0].evidence[0].id,
            },
          ],
        }
      },
    },
  )
  assert.equal(result.locale, 'en')
  assert.equal(result.question, '用 Rust 编写吗？')
  assert.equal(
    result.repos[0].checks[0].note,
    'Requested Rust. GitHub reports Rust.',
  )
  assert.equal(result.repos[0].insight.quote, raw.description)
  assert.ok(prompts.every((p) => p.includes('English')))
  assert.ok(
    events.every((e) => e.statusKey && !/\p{Script=Han}/u.test(e.label)),
  )
})
