import { displayStatus, statusText } from '../shared/search-status.mjs'
import { LocaleProvider, useLocale } from './Locale'
import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowLeft,
  BookOpen,
  Bookmark,
  ChevronRight,
  Compass,
  FolderGit2,
  GitCompareArrows,
  History,
  Layers3,
  LoaderCircle,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Square,
} from 'lucide-react'
import {
  Workspace,
  ReportIndex,
  AgentActivity,
  ResearchHistory,
} from './Workspace'
import {
  Comparison,
  Composer,
  PromptSuggestions,
  Modal,
  RepoList,
  ResultCard,
} from './ui'
import {
  EvidenceMatrix,
  QuestionEditor,
  ResearchProcess,
} from './ResearchWorkbench'
import sampleStudy, { displayRound, displayTitle } from './sample-search'
import { DailyPicks } from './DailyPicks'
import './style.css'
import './workbench.css'
import './daily.css'
import './discovery.css'

const key = 'askgithub.v1.'
function stored(name) {
  try {
    const rows = JSON.parse(localStorage.getItem(key + name))
    return Array.isArray(rows) ? rows : []
  } catch {
    return []
  }
}
function locationRoute() {
  return window.location.hash.slice(1) || 'explore'
}
function App() {
  const { t, locale, dateLocale } = useLocale()
  const [route, setRoute] = useState(locationRoute)
  const [saved, setSaved] = useState(() => stored('saved'))
  const [history, setHistory] = useState(() => stored('history'))
  const [draft, setDraft] = useState('')
  const [modal, setModal] = useState('')
  const [editor, setEditor] = useState(null)
  const [pending, setPending] = useState(null)
  const [working, setWorking] = useState(false)
  const [stage, setStage] = useState(null)
  const [events, setEvents] = useState([])
  const [error, setError] = useState('')
  const [selected, setSelected] = useState([])
  const [turnIndex, setTurnIndex] = useState(null)
  const [storageError, setStorageError] = useState(false)
  const inputRef = useRef(null),
    active = useRef(null)
  const concept = route.startsWith('study/')
  const id = concept ? route.slice(6) : null
  const study =
    history.find((s) => s.id === id) ||
    (id === sampleStudy.id ? sampleStudy : null)
  const rounds = study?.rounds || []
  const current = displayRound(rounds[turnIndex ?? rounds.length - 1], locale)
  function clearRun() {
    active.current?.abort()
    active.current = null
    setWorking(false)
    setError('')
    setPending(null)
    setStage(null)
    setEvents([])
    setSelected([])
    setTurnIndex(null)
    setModal('')
    setEditor(null)
    setDraft('')
  }
  function navigate(next) {
    clearRun()
    if (locationRoute() !== next) window.history.pushState(null, '', '#' + next)
    setRoute(next)
    window.scrollTo(0, 0)
  }
  useEffect(() => {
    function back() {
      clearRun()
      setRoute(locationRoute())
    }
    function shortcut(e) {
      if (
        e.key === '/' &&
        !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName) &&
        !document.querySelector('dialog[open]') &&
        inputRef.current
      ) {
        e.preventDefault()
        inputRef.current.focus()
      }
    }
    addEventListener('popstate', back)
    addEventListener('keydown', shortcut)
    return () => {
      removeEventListener('popstate', back)
      removeEventListener('keydown', shortcut)
      active.current?.abort()
    }
  }, [])
  useEffect(() => {
    try {
      localStorage.setItem(key + 'saved', JSON.stringify(saved))
      localStorage.setItem(key + 'history', JSON.stringify(history))
      setStorageError(false)
    } catch {
      setStorageError(true)
    }
  }, [saved, history])
  function toggle(repo) {
    setSaved((rows) =>
      rows.some((r) => r.name === repo.name)
        ? rows.filter((r) => r.name !== repo.name)
        : [repo, ...rows],
    )
  }
  async function run(question, follow = false, retry = null) {
    if (active.current || !question.trim()) return
    const task = retry
      ? { ...retry }
      : {
          id: follow ? id : crypto.randomUUID(),
          question,
          scope: follow ? current.repos.map((r) => r.name) : [],
          context: follow
            ? [...(current.context || []), current.question].slice(-5)
            : [],
        }
    const controller = new AbortController()
    const forkSample = task.id === sampleStudy.id
    if (forkSample) {
      task.id = crypto.randomUUID()
      task.fromSample = true
    }
    if (locationRoute() !== 'study/' + task.id) navigate('study/' + task.id)
    active.current = controller
    setWorking(true)
    setPending(task)
    setStage({ statusKey: 'connecting' })
    const activity = []
    setEvents([])
    setError('')
    setDraft('')
    setSelected([])
    setTurnIndex(null)
    try {
      const response = await fetch('/api/research', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          question,
          context: task.context,
          scope: task.scope,
          locale,
        }),
        signal: controller.signal,
      })
      if (!response.ok)
        throw Object.assign(new Error(), { statusKey: 'unavailable' })
      const reader = response.body
        .pipeThrough(new TextDecoderStream())
        .getReader()
      let buffer = '',
        result
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += value
        const events = buffer.split('\n')
        buffer = events.pop()
        for (const line of events.filter(Boolean)) {
          const event = JSON.parse(line)
          if (event.error)
            throw Object.assign(new Error(event.error), {
              statusKey: event.statusKey,
              code: event.code,
            })
          if (event.result) result = event.result
          else if (active.current === controller) {
            setStage(event)
            if (event.stage) {
              activity.push({ ...event, at: new Date().toISOString() })
              setEvents([...activity])
            }
          }
        }
      }
      if (active.current !== controller) return
      if (!result) throw Object.assign(new Error(), { statusKey: 'incomplete' })
      setHistory((rows) => {
        const prior =
          rows.find((s) => s.id === task.id) ||
          (task.fromSample ? sampleStudy : null)
        const next = {
          id: task.id,
          title: prior?.title || question,
          at: result.at,
          rounds: [...(prior?.rounds || []), { ...result, activity }].slice(
            -15,
          ),
        }
        return [next, ...rows.filter((s) => s.id !== task.id)].slice(0, 20)
      })
      setPending(null)
    } catch (e) {
      if (active.current === controller)
        setError({
          statusKey: controller.signal.aborted
            ? 'stopped'
            : e.statusKey || 'unavailable',
          code: e.code,
        })
    } finally {
      if (active.current === controller) {
        active.current = null
        setWorking(false)
      }
    }
  }
  function revise() {
    const task = pending || {
      id,
      scope: current.scope,
      context: current.context,
      question: current.question,
    }
    setEditor({ type: 'revise', question: task.question, task })
  }
  function askAbout(repo, criterion) {
    setEditor({
      type: 'target',
      question:
        locale === 'en'
          ? `Check “${criterion.label}” for ${repo.name}. Cite the repository and show how it is used.`
          : `请重点核实 ${repo.name} 的「${criterion.label}」，给出仓库原文和具体使用依据。`,
      task: {
        id,
        scope: [repo.name],
        context: [...(current.context || []), current.question].slice(-5),
      },
    })
  }
  function relax(criterion) {
    const others = current.brief.criteria.filter((c) => c.id !== criterion.id)
    const required = others.filter((c) => c.kind === 'must').map((c) => c.label)
    const compare = [
      ...others.filter((c) => c.kind === 'inspect').map((c) => c.label),
      criterion.label,
    ]
    const question =
      locale === 'en'
        ? `Search GitHub again. Requirements: ${required.join(', ')}. For comparison only: ${compare.join(', ')}.`
        : `请重新检索 GitHub 项目。必需满足：${required.join('、')}。仅用于比较：${compare.join('、')}。`

    setEditor({
      type: 'revise',
      question,
      task: { id, scope: [], context: [] },
    })
  }
  function submitEdit(question) {
    const task = { ...editor.task, question }
    active.current?.abort()
    active.current = null
    setEditor(null)
    run(question, false, task)
  }
  const candidateCount =
    current?.discovery?.examined.length ?? current?.repos.length
  const workingView = working || !!error
  const comparison =
    current?.repos.filter((r) => selected.includes(r.name)) || []
  function focusComposer() {
    inputRef.current?.focus({ preventScroll: true })
    inputRef.current?.scrollIntoView({ block: 'center' })
  }
  return (
    <>
      <Workspace
        route={route}
        navigate={navigate}
        savedCount={saved.length}
        onHelp={() => setModal('help')}
        onFocus={
          route === 'explore' ||
          (concept && !workingView && current?.repos.length)
            ? focusComposer
            : null
        }
      >
        {storageError && (
          <p role="status" className="notice">
            {t(
              '浏览器存储不可用，此次更改仅在当前页面保留。',
              'Browser storage is unavailable. Changes will last for this session only.',
            )}
          </p>
        )}
        {route === 'explore' && (
          <>
            <section
              className="discovery-hero"
              aria-labelledby="discovery-title"
            >
              <div className="discovery-center">
                <h1 id="discovery-title">
                  <label htmlFor="new-question">
                    {t(
                      '你想找什么开源项目？',
                      'What open-source project do you need?',
                    )}
                  </label>
                </h1>
                <p className="discovery-summary">
                  {t(
                    '描述你的使用场景，让 Agent 帮你找仓库、比方案、核对来源。',
                    'Describe your use case. Let the agent find repositories, compare options, and check the sources.',
                  )}
                </p>
                <PromptSuggestions
                  draft={draft}
                  onPick={(question) => {
                    setDraft(question)
                    inputRef.current?.focus({ preventScroll: true })
                  }}
                />
                <Composer
                  value={draft}
                  setValue={setDraft}
                  onSubmit={run}
                  inputRef={inputRef}
                />
                <button
                  className="discovery-sample"
                  onClick={() => navigate('study/' + sampleStudy.id)}
                >
                  <BookOpen size={14} />
                  {t('查看完整检索示例', 'Explore a sample search')}
                  <ChevronRight size={13} />
                </button>
              </div>
            </section>
            <DailyPicks
              saved={saved}
              toggle={toggle}
              onAsk={(name, question) =>
                setEditor({
                  type: 'target',
                  question,
                  task: { id: crypto.randomUUID(), scope: [name], context: [] },
                })
              }
            />
            <div className="home-history">
              <ResearchHistory history={history} navigate={navigate} />
            </div>
          </>
        )}
        {(route === 'saved' || route === 'history') && (
          <>
            <div className="page-title">
              <h1>
                {route === 'saved'
                  ? t('我的收藏', 'Saved repositories')
                  : t('检索历史', 'Search history')}
              </h1>
              <button className="secondary" onClick={() => navigate('explore')}>
                <Plus size={16} />
                {t('新检索', 'New search')}
              </button>
            </div>
            <p className="sub">
              {route === 'saved'
                ? t(
                    '在这台设备上保存的开源项目。',
                    'Open-source repositories saved on this device.',
                  )
                : t(
                    '回到之前的问题、候选仓库和检索依据。',
                    'Revisit your queries, candidates, and supporting evidence.',
                  )}
            </p>
            {route === 'saved' && saved.length > 0 ? (
              <RepoList repos={saved} saved={saved} toggle={toggle} />
            ) : route === 'history' && history.length > 0 ? (
              <div className="history-list">
                {history.map((s) => (
                  <button key={s.id} onClick={() => navigate('study/' + s.id)}>
                    <History size={20} />
                    <div>
                      <strong>{displayTitle(s, locale)}</strong>
                      <p>
                        {t(
                          `${s.rounds.length} 轮检索`,
                          `${s.rounds.length} ${s.rounds.length === 1 ? 'round' : 'rounds'}`,
                        )}{' '}
                        · {new Date(s.at).toLocaleDateString(dateLocale)}
                      </p>
                    </div>
                    <ChevronRight size={16} />
                  </button>
                ))}
              </div>
            ) : (
              <div className="empty">
                {route === 'saved' ? <Bookmark /> : <History />}
                <h2>
                  {route === 'saved'
                    ? t('还没有收藏仓库', 'No saved repositories yet')
                    : t('还没有检索记录', 'No searches yet')}
                </h2>
                <p>
                  {route === 'saved'
                    ? t(
                        '在仓库旁点击书签，可在这里再次找到它。',
                        'Bookmark a repository to find it here.',
                      )
                    : t(
                        '完成一次检索后，可以在这里恢复结果。',
                        'Completed searches appear here.',
                      )}
                </p>
                <button className="primary" onClick={() => navigate('explore')}>
                  {t('去探索', 'Explore repositories')}
                </button>
              </div>
            )}
          </>
        )}
        {concept && (
          <>
            <div className="view-top">
              <button className="back" onClick={() => navigate('explore')}>
                <ArrowLeft size={16} />
                {t('返回探索', 'Back to Explore')}
              </button>
              {rounds.length > 1 && !workingView && (
                <label className="round">
                  {t('检索轮次', 'Search round')}{' '}
                  <select
                    aria-label={t('检索轮次', 'Search round')}
                    value={turnIndex ?? rounds.length - 1}
                    onChange={(e) => {
                      setTurnIndex(Number(e.target.value))
                      setSelected([])
                      setDraft('')
                    }}
                  >
                    {rounds.map((_, i) => (
                      <option key={i} value={i}>
                        {t(`第 ${i + 1} 轮`, `Round ${i + 1}`)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            <h1 className="research-question">
              {pending?.question ||
                current?.question ||
                t('检索记录', 'Search record')}
            </h1>
            {workingView ? (
              <section className="progress-panel">
                <div className="progress-title" role="status">
                  {working ? (
                    <LoaderCircle className="spin" />
                  ) : (
                    <Square size={18} />
                  )}
                  <h2>{displayStatus(error || stage, locale)}</h2>
                </div>
                <ResearchProcess events={events} onEdit={revise} />
                <div className="actions">
                  {working ? (
                    <button
                      className="secondary"
                      onClick={() => active.current?.abort()}
                    >
                      <Square size={13} />
                      {t('停止检索', 'Stop search')}
                    </button>
                  ) : (
                    <>
                      <button
                        className="primary"
                        onClick={() => run(pending.question, false, pending)}
                      >
                        <RotateCcw size={15} />
                        {t('重试', 'Retry')}
                      </button>
                    </>
                  )}
                </div>
              </section>
            ) : current ? (
              <>
                <div className="report-meta">
                  {id === sampleStudy.id && (
                    <span className="sample-tag">
                      {t('检索快照', 'Search snapshot')}
                    </span>
                  )}
                  <span>
                    <FolderGit2 size={15} />
                    {t(
                      `${candidateCount} 个候选`,
                      `${candidateCount} ${candidateCount === 1 ? 'candidate' : 'candidates'}`,
                    )}
                  </span>
                  <span>
                    {current.mode === 'ai'
                      ? t('AI 解读 · ', 'AI analysis · ') +
                        (current.model || t('已核对引文', 'citations checked'))
                      : t('GitHub 来源资料', 'GitHub sources')}
                  </span>
                  {current.mode === 'ai' &&
                    (current.locale || 'zh') !== locale && (
                      <span>{t('解读语言 · 英文', 'Analysis in Chinese')}</span>
                    )}
                  <span>
                    {new Date(current.at).toLocaleString(dateLocale, {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                {current.conclusion && (
                  <section className="assessment">
                    <h2>
                      <Sparkles size={19} />
                      {t('选型结论', 'Recommendation')}
                    </h2>
                    <p>{current.conclusion.text}</p>
                    <div className="sources">
                      {current.conclusion.sources.map((name) => (
                        <button
                          key={name}
                          onClick={() => {
                            const card = document.getElementById('card-' + name)
                            card?.scrollIntoView({ block: 'center' })
                            card
                              ?.querySelector('summary')
                              ?.focus({ preventScroll: true })
                            card
                              ?.querySelector('details')
                              ?.setAttribute('open', '')
                          }}
                        >
                          <BookOpen size={13} />
                          {name}
                        </button>
                      ))}
                    </div>
                  </section>
                )}
                {current.brief ? (
                  <ResearchProcess
                    events={current.activity}
                    result={current}
                    onEdit={revise}
                  />
                ) : current.activity?.length ? (
                  <AgentActivity events={current.activity} />
                ) : (
                  <details className="query-detail">
                    <summary>
                      {current.scope.length
                        ? t('本轮候选范围', 'Repositories in scope')
                        : t('查看实际检索式', 'View search queries')}
                    </summary>
                    <div className="chips">
                      {(current.scope.length
                        ? current.scope
                        : current.queries
                      ).map((q) => (
                        <code key={q}>{q}</code>
                      ))}
                    </div>
                  </details>
                )}
                {current.brief &&
                  current.repos.length + current.screened.length > 0 && (
                    <EvidenceMatrix
                      key={current.at}
                      result={current}
                      onAsk={askAbout}
                      onRelax={relax}
                    />
                  )}
                <div className="notebook-layout">
                  <div className="notebook-body">
                    {current.warnings.map((w, i) => (
                      <p key={w} className="notice">
                        {current.warningKeys?.[i]
                          ? statusText(current.warningKeys[i], locale)
                          : displayStatus({ label: w }, locale)}
                      </p>
                    ))}
                    {current.repos.length ? (
                      <>
                        <div className="results-header">
                          <h2>
                            {current.brief && current.mode === 'ai'
                              ? t('符合条件的项目', 'Matching projects')
                              : t('候选仓库', 'Candidate repositories')}
                          </h2>
                          <button
                            className="secondary"
                            disabled={selected.length < 2}
                            onClick={() => setModal('compare')}
                          >
                            <GitCompareArrows size={16} />
                            {t('对比', 'Compare')}
                            {selected.length
                              ? ' (' + selected.length + ')'
                              : ''}
                          </button>
                        </div>
                        <div className="results">
                          {current.repos.map((r) => (
                            <ResultCard
                              key={r.name}
                              repo={r}
                              criteria={current.brief?.criteria}
                              saved={saved.some((s) => s.name === r.name)}
                              toggle={toggle}
                              selected={selected.includes(r.name)}
                              full={selected.length >= 3}
                              select={(n) =>
                                setSelected((items) =>
                                  items.includes(n)
                                    ? items.filter((v) => v !== n)
                                    : [...items, n],
                                )
                              }
                            />
                          ))}
                        </div>
                        <section className="follow">
                          <h2>{t('继续追问', 'Ask a follow-up')}</h2>
                          <Composer
                            scope
                            value={draft}
                            setValue={setDraft}
                            onSubmit={(q) => run(q, true)}
                            inputRef={inputRef}
                          />
                        </section>
                      </>
                    ) : (
                      <div className="empty">
                        <Search />
                        <h2>
                          {current.screened?.length
                            ? t(
                                '本轮没有项目通过全部必需条件',
                                'No project met all requirements',
                              )
                            : t('没有找到匹配仓库', 'No matching repositories')}
                        </h2>
                        <p>
                          {current.screened?.length
                            ? t(
                                '可以在矩阵中核查筛选依据，或调整问题继续检索。',
                                'Check the evidence matrix or revise your query and search again.',
                              )
                            : t(
                                '试试更宽泛的需求，或去掉一个限制条件。',
                                'Try a broader query or remove a constraint.',
                              )}
                        </p>
                        <button className="secondary" onClick={revise}>
                          {t('调整问题', 'Revise query')}
                        </button>
                      </div>
                    )}
                  </div>
                  {current.repos.length > 0 && (
                    <ReportIndex
                      repos={current.repos}
                      onFollow={focusComposer}
                    />
                  )}
                </div>
              </>
            ) : (
              <div className="empty">
                <BookOpen />
                <p>
                  {t(
                    '当前浏览器没有这次检索的记录。',
                    'This search is unavailable in this browser.',
                  )}
                </p>
                <button className="primary" onClick={() => navigate('explore')}>
                  {t('开始新检索', 'Start a new search')}
                </button>
              </div>
            )}
          </>
        )}
      </Workspace>
      {editor && (
        <QuestionEditor
          editor={editor}
          onClose={() => setEditor(null)}
          onSubmit={submitEdit}
        />
      )}
      {modal === 'compare' && (
        <Modal
          title={t('候选项目对比', 'Compare repositories')}
          close={() => setModal('')}
        >
          <Comparison repos={comparison} />
        </Modal>
      )}
      {modal === 'help' && (
        <Modal
          title={t('使用指南', 'How to use AskGitHub')}
          close={() => setModal('')}
        >
          <div className="guide">
            {[
              [
                Compass,
                t('提出需求', 'Describe what you need'),
                t(
                  '描述使用场景与约束，如部署环境、语言或许可证。输入框内按 Enter 提交，Shift + Enter 换行。',
                  'Include your use case and constraints, such as environment, language, or license. Press Enter to search or Shift + Enter for a new line.',
                ),
              ],
              [
                BookOpen,
                t('核查依据', 'Check the evidence'),
                t(
                  '检索过程会列出实际检索式与读取范围。点击证据矩阵中的格子，核查匹配依据与原文。',
                  'The search trace shows the queries and repositories inspected. Select a matrix cell to check its rationale and source.',
                ),
              ],
              [
                Layers3,
                t('比较和追问', 'Compare and follow up'),
                t(
                  '勾选两到三个候选进行横向对比。在结果下方继续提问会沿用当前候选。',
                  'Select two or three candidates to compare. Ask a follow-up to search within the current shortlist.',
                ),
              ],
              [
                Bookmark,
                t('保存检索记录', 'Keep your searches'),
                t(
                  '收藏和最近 20 份检索记录保存在此浏览器，每份保留最近 15 轮。',
                  'This browser stores your bookmarks and 20 most recent searches, with up to 15 rounds each.',
                ),
              ],
            ].map(([Icon, title, info]) => (
              <div key={title}>
                <Icon size={19} />
                <div>
                  <b>{title}</b>
                  <p>{info}</p>
                </div>
              </div>
            ))}
          </div>
        </Modal>
      )}
    </>
  )
}
createRoot(document.getElementById('root')).render(
  <LocaleProvider>
    <App />
  </LocaleProvider>,
)
