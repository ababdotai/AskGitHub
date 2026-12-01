import { useLocale } from './Locale'
import React, { useState } from 'react'
import {
  ArrowDownRight,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCheck,
  CircleHelp,
  FlaskConical,
  CircleX,
  FileSearch,
  GitBranch,
  ListFilter,
  ListTree,
  MessageSquarePlus,
  Pencil,
  Table2,
} from 'lucide-react'
import { githubUrl, Modal } from './ui'

const getVerdictLabels = (t) => ({
  match: t('符合要求', 'Matches'),
  review: t('待核实', 'Unverified'),
  excluded: t('已排除', 'Excluded'),
})
const stateIcons = { met: Check, miss: CircleX, unknown: CircleHelp }

function checkLabel(t, state, criterion) {
  if (state === 'unknown') return t('待核实', 'Unverified')
  if (criterion.kind === 'inspect')
    return state === 'met' ? t('有资料', 'Documented') : t('有限制', 'Limited')
  return state === 'met' ? t('符合', 'Meets') : t('不符', 'Doesn’t meet')
}
function sourceUrl(name, source) {
  if (source === 'GitHub API') return 'https://api.github.com/repos/' + name
  return githubUrl(name) + (source === 'README' ? '#readme' : '')
}

export function ResearchProcess({ events = [], result, onEdit }) {
  const { t } = useLocale()
  const search = events.find((e) => e.stage === 'search')
  const brief = result?.brief || search?.brief
  const discovery =
    result?.discovery || events.find((e) => e.discovery)?.discovery
  const queries = search?.queries || result?.queries || []
  const scope = search?.scope || result?.scope || []
  const branches =
    discovery?.branches ||
    (scope.length ? scope : queries).map((query) => ({
      query,
      scoped: !!scope.length,
    }))
  const sources = new Map(
    events
      .filter((e) => e.stage === 'source')
      .map((e) => [e.name, e.available]),
  )
  const repos = result ? [...result.repos, ...(result.screened || [])] : []
  for (const r of repos)
    if (!sources.has(r.name)) sources.set(r.name, !!r.excerpt)
  return (
    <section
      className="research-process"
      aria-label={t('检索过程', 'Search trace')}
    >
      <div className="wb-heading">
        <h2>
          <ListTree size={18} />
          {t('检索过程', 'Search trace')}
        </h2>
        <button className="secondary" onClick={onEdit}>
          <Pencil size={14} />
          {t('调整问题', 'Revise query')}
        </button>
      </div>
      <div className="process-columns">
        <section className="process-step">
          <h3>
            <ListFilter size={16} />
            {t('需求拆解', 'Query breakdown')}
          </h3>
          {brief ? (
            <>
              {brief.origin !== 'question' && (
                <p className="plan-goal">{brief.goal}</p>
              )}
              <ul className="criterion-list">
                {brief.criteria.map((c) => (
                  <li key={c.id}>
                    <span className={'kind ' + c.kind}>
                      {c.kind === 'must'
                        ? t('必需', 'Required')
                        : t('比较', 'Compare')}
                    </span>
                    <span>{c.label}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="step-wait">
              {t(
                '正在整理用途、硬性要求和比较维度。',
                'Identifying the use case, requirements, and comparison criteria.',
              )}
            </p>
          )}
        </section>
        <section className="process-step">
          <h3>
            <GitBranch size={16} />
            {scope.length
              ? t('追问范围', 'Follow-up scope')
              : t('检索路径', 'Search queries')}
          </h3>
          {branches.length ? (
            <ul className="branch-list">
              {branches.map((b) => (
                <li key={b.query}>
                  <a
                    href={
                      b.scoped
                        ? githubUrl(b.query)
                        : 'https://github.com/search?' +
                          new URLSearchParams({
                            type: 'repositories',
                            q: b.query,
                          })
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    <code>{b.query}</code>
                    <ArrowUpRight size={12} />
                  </a>
                  <small>
                    {b.ok === undefined
                      ? t('等待返回', 'Pending')
                      : !b.ok
                        ? t('请求失败', 'Request failed')
                        : b.scoped
                          ? t('仓库已读取', 'Repository retrieved')
                          : t(
                              `本页返回 ${b.count} 个`,
                              `${b.count} returned on this page`,
                            )}
                  </small>
                </li>
              ))}
            </ul>
          ) : (
            <p className="step-wait">
              {t(
                '检索式生成后在这里显示。',
                'Queries will appear here when ready.',
              )}
            </p>
          )}
        </section>
        <section className="process-step">
          <h3>
            <FileSearch size={16} />
            {t('读取仓库资料', 'Repository sources')}
          </h3>
          {discovery?.examined.length ? (
            <>
              {!scope.length && (
                <p className="fusion-note">
                  {t(
                    '按各检索式中的排名合并，取前 5 个精读。',
                    'Combines rankings across queries and inspects up to five repositories.',
                  )}
                </p>
              )}
              <ul className="read-list">
                {discovery.examined.map((name) => (
                  <li key={name}>
                    <a href={githubUrl(name)} target="_blank" rel="noreferrer">
                      {name}
                    </a>
                    <small>
                      {!sources.has(name)
                        ? t('待读取', 'Queued')
                        : sources.get(name)
                          ? 'README ✓'
                          : t('仅元数据', 'Metadata only')}
                    </small>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="step-wait">
              {discovery
                ? t(
                    '本轮没有可读取的候选。',
                    'No candidates to inspect in this round.',
                  )
                : t(
                    '取得候选后逐个读取 README。',
                    'READMEs will be retrieved as candidates arrive.',
                  )}
            </p>
          )}
        </section>
      </div>
      {discovery && (
        <dl className="research-counts">
          {[
            [discovery.unique, t('去重候选', 'Unique candidates')],
            [discovery.examined.length, t('选入精读', 'Inspected')],
            [
              [...sources.values()].filter(Boolean).length,
              t('已取 README', 'READMEs retrieved'),
            ],
            ...(result
              ? [
                  [
                    repos.filter((r) => r.verdict === 'match').length,
                    t('符合必需条件', 'Meet requirements'),
                  ],
                ]
              : []),
          ].map(([value, label]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}

export function EvidenceMatrix({ result, onAsk, onRelax }) {
  const { t } = useLocale()
  const verdictLabels = getVerdictLabels(t)
  const { criteria } = result.brief
  const repos = [...result.repos, ...result.screened]
  const [filter, setFilter] = useState('all')
  const [selection, select] = useState(null)
  const [relaxedId, setRelaxedId] = useState(null)
  const visible = repos.filter((r) => filter === 'all' || r.verdict === filter)
  const repo = visible.find((r) => r.name === selection?.name) || visible[0]
  const criterion =
    criteria.find(
      (c) => repo?.name === selection?.name && c.id === selection.id,
    ) ||
    criteria.find(
      (c) =>
        c.field === 'content' &&
        repo?.checks.some((k) => k.criterion === c.id && k.quote),
    ) ||
    criteria[0]
  if (!repo || !criterion) return null
  const check = repo.checks.find((k) => k.criterion === criterion.id)
  const label = checkLabel(t, check.state, criterion)
  const required = criteria.filter((c) => c.kind === 'must')
  const relaxed = required.find((c) => c.id === relaxedId)
  const gained = relaxed
    ? repos.filter(
        (r) =>
          r.verdict !== 'match' &&
          required.every(
            (c) =>
              c.id === relaxed.id ||
              r.checks.find((k) => k.criterion === c.id)?.state === 'met',
          ),
      )
    : []
  return (
    <section
      className="matrix-panel"
      aria-label={t('选型证据矩阵', 'Evidence matrix')}
    >
      <div className="wb-heading">
        <h2>
          <Table2 size={18} />
          {t('选型证据矩阵', 'Evidence matrix')}
        </h2>
        <span className="matrix-hint">
          {t('选择单元格查看依据', 'Select a cell to inspect its source')}
        </span>
      </div>
      <div
        className="matrix-filters"
        aria-label={t('按核查结果筛选', 'Filter by verdict')}
      >
        {Object.entries({ all: t('全部', 'All'), ...verdictLabels }).map(
          ([key, title]) => {
            const count =
              key === 'all'
                ? repos.length
                : repos.filter((r) => r.verdict === key).length
            return (
              <button
                key={key}
                type="button"
                aria-pressed={key === filter}
                disabled={!count}
                onClick={() => setFilter(key)}
              >
                {title}
                <span>{count}</span>
              </button>
            )
          },
        )}
      </div>
      <div
        className="evidence-table-scroll"
        role="region"
        aria-label={t('按项目对比条件', 'Compare criteria by repository')}
        tabIndex={0}
      >
        <table className="evidence-table">
          <thead>
            <tr>
              <th scope="col">{t('候选仓库', 'Candidate repositories')}</th>
              {criteria.map((c) => (
                <th scope="col" key={c.id}>
                  <span>
                    {c.kind === 'must'
                      ? t('必需条件', 'Requirement')
                      : t('比较维度', 'Comparison')}
                  </span>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.name}>
                <th scope="row">
                  <a href={githubUrl(r.name)} target="_blank" rel="noreferrer">
                    {r.name}
                  </a>
                  <span className="row-verdict">
                    {verdictLabels[r.verdict]}
                  </span>
                </th>
                {criteria.map((c) => {
                  const k = r.checks.find((item) => item.criterion === c.id)
                  const Icon = stateIcons[k.state],
                    text = checkLabel(t, k.state, c)
                  return (
                    <td key={c.id}>
                      <button
                        className={'evidence-cell ' + k.state}
                        aria-pressed={
                          repo.name === r.name && criterion.id === c.id
                        }
                        aria-label={[r.name, c.label, text].join(' · ')}
                        onClick={() => select({ name: r.name, id: c.id })}
                      >
                        <Icon size={15} />
                        {text}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <section
        className="citation-pane"
        aria-label={t('单项证据', 'Evidence for this criterion')}
        aria-live="polite"
      >
        <div className="citation-title">
          <BookOpen size={16} />
          <strong>{repo.name}</strong>
          <span> / </span>
          {criterion.label}
        </div>
        <div className="citation-facts">
          <span>
            {repo.language || t('语言未标注', 'Language unspecified')}
          </span>
          <span>{repo.license || t('许可证待确认', 'License unverified')}</span>
          {repo.pushed && (
            <span>
              {t('最近推送', 'Last push')} {repo.pushed.slice(0, 10)}
            </span>
          )}
        </div>
        <p>
          <b className={'check-text ' + check.state}>{label}</b>
          {check.note ||
            (check.state === 'unknown'
              ? t(
                  '本轮资料不足以判断这项条件。',
                  'The available sources do not establish this criterion.',
                )
              : t(
                  '本项依据来自以下仓库记录。',
                  'This finding is based on the following repository record.',
                ))}
        </p>
        {check.quote && <blockquote>{check.quote}</blockquote>}
        <div className="citation-actions">
          {check.source && (
            <a
              href={sourceUrl(repo.name, check.source)}
              target="_blank"
              rel="noreferrer"
            >
              {check.source}
              <ArrowUpRight size={13} />
            </a>
          )}
          <button className="secondary" onClick={() => onAsk(repo, criterion)}>
            <MessageSquarePlus size={14} />
            {t('只追问这个项目', 'Ask about this project')}
          </button>
        </div>
      </section>
      {required.length > 1 && (
        <section
          className="constraint-lab"
          aria-label={t('条件试算', 'What if?')}
        >
          <div className="lab-heading">
            <FlaskConical size={16} />
            <h3>{t('条件试算', 'What if?')}</h3>
          </div>
          <label>
            {t('如果放宽', 'Relax')}
            <select
              aria-label={t(
                '选择要放宽的条件',
                'Choose a requirement to relax',
              )}
              value={relaxedId || ''}
              onChange={(e) => setRelaxedId(e.target.value || null)}
            >
              <option value="">
                {t('选择一个必需条件', 'Choose a requirement')}
              </option>
              {required.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          {relaxed && (
            <div className="lab-result" role="status">
              <p>
                {gained.length
                  ? t(
                      `已有候选中，另外 ${gained.length} 个项目有证据满足其余必需条件。`,
                      `${gained.length} additional ${gained.length === 1 ? 'repository meets' : 'repositories meet'} the remaining requirements.`,
                    )
                  : t(
                      '已有候选中，没有更多项目被证实满足其余必需条件。',
                      'No additional candidates are confirmed to meet the remaining requirements.',
                    )}
              </p>
              {gained.length > 0 && (
                <ul>
                  {gained.map((r) => (
                    <li key={r.name}>
                      <a
                        href={githubUrl(r.name)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {r.name}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              <button className="secondary" onClick={() => onRelax(relaxed)}>
                <GitBranch size={14} />
                {t('用这个条件重新检索', 'Search with this change')}
              </button>
            </div>
          )}
        </section>
      )}
    </section>
  )
}

export function QuestionEditor({ editor, onClose, onSubmit }) {
  const { t } = useLocale()
  const [value, setValue] = useState(editor.question)
  const target = editor.type === 'target'
  return (
    <Modal
      title={
        target
          ? t('追问单个项目', 'Ask about a project')
          : t('调整检索问题', 'Revise search query')
      }
      close={onClose}
    >
      <form
        className="question-editor"
        onSubmit={(e) => {
          e.preventDefault()
          if (value.trim()) onSubmit(value.trim())
        }}
      >
        <p>
          {target
            ? t(
                `本轮范围限定为 ${editor.task.scope[0]}。`,
                `This search is limited to ${editor.task.scope[0]}.`,
              )
            : editor.task.scope?.length
              ? t(
                  '提交后将在当前候选范围内按新问题核查。',
                  'Your revised query will run against the current candidates.',
                )
              : t(
                  '提交后将按新问题重新检索 GitHub。',
                  'Your revised query will start a new GitHub search.',
                )}
        </p>
        <label htmlFor="steer-question">{t('检索问题', 'Search query')}</label>
        <textarea
          id="steer-question"
          autoFocus
          rows={4}
          maxLength={800}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <div className="actions">
          <button type="button" className="secondary" onClick={onClose}>
            {t('取消', 'Cancel')}
          </button>
          <button className="primary" disabled={!value.trim()}>
            {target ? <ArrowDownRight size={15} /> : <CheckCheck size={15} />}{' '}
            {target
              ? t('开始追问', 'Ask follow-up')
              : t('按新问题检索', 'Run revised search')}
          </button>
        </div>
      </form>
    </Modal>
  )
}
