import test from 'node:test'
import assert from 'node:assert/strict'
import {
  basicQueries,
  fuse,
  research,
  validateInsights,
  indexEvidence,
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
test('follow-up keeps the supplied candidates and skips a new search plan', async () => {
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
  assert.deepEqual(stages, ['search', 'read'])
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
