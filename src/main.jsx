import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowLeft,
  Bot,
  Database,
  FileText,
  GitFork,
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
  Examples,
  Modal,
  RepoList,
  ResultCard,
} from './ui'
import catalog from './catalog.json'
import './style.css'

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
  const [route, setRoute] = useState(locationRoute)
  const [saved, setSaved] = useState(() => stored('saved'))
  const [history, setHistory] = useState(() => stored('history'))
  const [draft, setDraft] = useState('')
  const [modal, setModal] = useState('')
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
  const study = history.find((s) => s.id === id)
  const rounds = study?.rounds || []
  const current = rounds[turnIndex ?? rounds.length - 1]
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
    const task = retry || {
      id: follow ? id : crypto.randomUUID(),
      question,
      scope: follow ? current.repos.map((r) => r.name) : [],
      context: follow
        ? [...(current.context || []), current.question].slice(-5)
        : [],
    }
    const controller = new AbortController()
    if (!follow && !retry) navigate('study/' + task.id)
    active.current = controller
    setWorking(true)
    setPending(task)
    setStage({ label: '正在连接研究服务' })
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
        }),
        signal: controller.signal,
      })
      if (!response.ok) throw new Error('研究服务暂时不可用，请重试。')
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
          if (event.error) throw new Error(event.error)
          if (event.result) result = event.result
          else if (active.current === controller) {
            setStage((previous) => ({ ...previous, ...event }))
            if (event.stage) {
              activity.push({ ...event, at: new Date().toISOString() })
              setEvents([...activity])
            }
          }
        }
      }
      if (active.current !== controller) return
      if (!result) throw new Error('连接中断，未收到完整研究结果。')
      setHistory((rows) => {
        const prior = rows.find((s) => s.id === task.id)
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
        setError(controller.signal.aborted ? '研究已停止。' : e.message)
    } finally {
      if (active.current === controller) {
        active.current = null
        setWorking(false)
      }
    }
  }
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
            浏览器存储不可用，此次更改仅在当前页面保留。
          </p>
        )}
        {route === 'explore' && (
          <>
            <div className="home-layout">
              <div className="main-column">
                <section className="ask-panel">
                  <div className="intro">
                    <span className="agent-avatar">
                      <Bot size={28} />
                    </span>
                    <div>
                      <h1>向 Agent 提问</h1>
                      <p>
                        从一个具体需求出发，查找开源仓库、比较方案并核查原文。
                      </p>
                    </div>
                  </div>
                  <Composer
                    value={draft}
                    setValue={setDraft}
                    onSubmit={run}
                    inputRef={inputRef}
                  />
                </section>
                <section className="picks">
                  <div className="section-heading">
                    <h2>
                      <BookOpen size={17} />
                      精选仓库{' '}
                      <span className="counter">{catalog.repos.length}</span>
                    </h2>
                    <span className="section-note">
                      快照 · {catalog.fetched}
                    </span>
                  </div>
                  <RepoList
                    repos={catalog.repos}
                    saved={saved}
                    toggle={toggle}
                  />
                </section>
              </div>
              <aside className="home-aside">
                <Examples onRun={(q) => run(q)} />
                <section className="aside-section">
                  <h2>
                    <Database size={16} />
                    研究来源
                  </h2>
                  <div className="source-entry">
                    <GitFork size={15} />
                    <div>
                      <strong>GitHub 公共仓库</strong>
                      <p>项目描述、语言、许可证及最近推送。</p>
                    </div>
                  </div>
                  <div className="source-entry">
                    <FileText size={15} />
                    <div>
                      <strong>README</strong>
                      <p>项目声明的功能、依赖和使用方式。</p>
                    </div>
                  </div>
                </section>
                <ResearchHistory history={history} navigate={navigate} />
              </aside>
            </div>
          </>
        )}
        {(route === 'saved' || route === 'history') && (
          <>
            <div className="page-title">
              <h1>{route === 'saved' ? '我的收藏' : '研究历史'}</h1>
              <button className="secondary" onClick={() => navigate('explore')}>
                <Plus size={16} />
                新研究
              </button>
            </div>
            <p className="sub">
              {route === 'saved'
                ? '在这台设备上保存的开源项目。'
                : '回到之前的问题、候选仓库和研究依据。'}
            </p>
            {route === 'saved' && saved.length > 0 ? (
              <RepoList repos={saved} saved={saved} toggle={toggle} />
            ) : route === 'history' && history.length > 0 ? (
              <div className="history-list">
                {history.map((s) => (
                  <button key={s.id} onClick={() => navigate('study/' + s.id)}>
                    <History size={20} />
                    <div>
                      <strong>{s.title}</strong>
                      <p>
                        {s.rounds.length} 轮研究 ·{' '}
                        {new Date(s.at).toLocaleDateString('zh-CN')}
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
                  {route === 'saved' ? '还没有收藏仓库' : '还没有研究记录'}
                </h2>
                <p>
                  {route === 'saved'
                    ? '在仓库旁点击书签，可在这里再次找到它。'
                    : '完成一次研究后，可以在这里恢复结果。'}
                </p>
                <button className="primary" onClick={() => navigate('explore')}>
                  去探索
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
                返回探索
              </button>
              {rounds.length > 1 && !workingView && (
                <label className="round">
                  研究轮次{' '}
                  <select
                    aria-label="研究轮次"
                    value={turnIndex ?? rounds.length - 1}
                    onChange={(e) => {
                      setTurnIndex(Number(e.target.value))
                      setSelected([])
                      setDraft('')
                    }}
                  >
                    {rounds.map((_, i) => (
                      <option key={i} value={i}>
                        第 {i + 1} 轮
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            <h1 className="research-question">
              {pending?.question || current?.question || '研究记录'}
            </h1>
            {workingView ? (
              <section className="progress-panel" role="status">
                <div className="progress-title">
                  {working ? (
                    <LoaderCircle className="spin" />
                  ) : (
                    <Square size={18} />
                  )}
                  <h2>{error || stage?.label}</h2>
                </div>
                <AgentActivity events={events} live />
                <div className="actions">
                  {working ? (
                    <button
                      className="secondary"
                      onClick={() => active.current?.abort()}
                    >
                      <Square size={13} />
                      停止研究
                    </button>
                  ) : (
                    <>
                      <button
                        className="primary"
                        onClick={() => run(pending.question, false, pending)}
                      >
                        <RotateCcw size={15} />
                        重试
                      </button>
                      <button
                        className="secondary"
                        onClick={() => {
                          const q = pending.question
                          if (!rounds.length) navigate('explore')
                          else {
                            setPending(null)
                            setError('')
                          }
                          setDraft(q)
                        }}
                      >
                        编辑问题
                      </button>
                    </>
                  )}
                </div>
              </section>
            ) : current ? (
              <>
                <div className="report-meta">
                  <span>
                    <FolderGit2 size={15} />
                    {current.repos.length} 个候选
                  </span>
                  <span>
                    {current.mode === 'ai'
                      ? 'AI 解读 · ' + (current.model || '已核对引文')
                      : 'GitHub 来源资料'}
                  </span>
                  <span>
                    {new Date(current.at).toLocaleString('zh-CN', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                {current.activity?.length ? (
                  <AgentActivity events={current.activity} />
                ) : (
                  <details className="query-detail">
                    <summary>
                      {current.scope.length ? '本轮候选范围' : '查看实际检索式'}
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
                <div className="notebook-layout">
                  <div className="notebook-body">
                    {current.conclusion && (
                      <section className="assessment">
                        <h2>
                          <Sparkles size={19} />
                          选型结论
                        </h2>
                        <p>{current.conclusion.text}</p>
                        <div className="sources">
                          {current.conclusion.sources.map((name) => (
                            <button
                              key={name}
                              onClick={() => {
                                const card = document.getElementById(
                                  'card-' + name,
                                )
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
                    {current.warnings.map((w) => (
                      <p key={w} className="notice">
                        {w}
                      </p>
                    ))}
                    {current.repos.length ? (
                      <>
                        <div className="results-header">
                          <h2>候选仓库</h2>
                          <button
                            className="secondary"
                            disabled={selected.length < 2}
                            onClick={() => setModal('compare')}
                          >
                            <GitCompareArrows size={16} />
                            对比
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
                          <h2>继续追问</h2>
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
                        <h2>没有找到匹配仓库</h2>
                        <p>试试更宽泛的需求，或去掉一个限制条件。</p>
                        <button
                          className="secondary"
                          onClick={() => {
                            navigate('explore')
                            setDraft(current.question)
                          }}
                        >
                          调整问题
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
                <p>当前浏览器没有这份已完成的研究。</p>
                <button className="primary" onClick={() => navigate('explore')}>
                  开始新研究
                </button>
              </div>
            )}
          </>
        )}
      </Workspace>
      {modal === 'compare' && (
        <Modal title="候选项目对比" close={() => setModal('')}>
          <Comparison repos={comparison} />
        </Modal>
      )}
      {modal === 'help' && (
        <Modal title="使用指南" close={() => setModal('')}>
          <div className="guide">
            {[
              [
                Compass,
                '提出需求',
                '描述使用场景与约束，如部署环境、语言或许可证。输入框内按 Enter 提交，Shift + Enter 换行。',
              ],
              [
                BookOpen,
                '核查依据',
                '展开候选的引用原文，查看 README 或仓库描述。仅在引用可回溯时展示 AI 解读。',
              ],
              [
                Layers3,
                '比较和追问',
                '勾选两到三个候选进行横向对比。在结果下方继续提问会沿用当前候选。',
              ],
              [
                Bookmark,
                '保留研究',
                '收藏和最近 20 份研究保存在此浏览器，每份保留最近 15 轮。',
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
createRoot(document.getElementById('root')).render(<App />)
