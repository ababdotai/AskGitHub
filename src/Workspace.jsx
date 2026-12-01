import React from 'react'
import {
  Activity,
  Bookmark,
  BookOpen,
  Bot,
  ChevronRight,
  CircleHelp,
  Compass,
  FileText,
  History,
  Search,
} from 'lucide-react'

const navigation = [
  ['explore', '探索', Compass],
  ['saved', '收藏', Bookmark],
  ['history', '研究历史', History],
]

export function Workspace({
  route,
  navigate,
  savedCount,
  onHelp,
  onFocus,
  children,
}) {
  const study = route.startsWith('study/')
  return (
    <div className="workspace">
      <a
        className="skip-link"
        href="#content"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('content')?.focus()
        }}
      >
        跳至主要内容
      </a>
      <header className="site-header">
        <div className="header-bar">
          <a
            href="#explore"
            className="brand"
            onClick={(e) => {
              e.preventDefault()
              navigate('explore')
            }}
          >
            <img src="/mark.svg" alt="" width="32" height="32" />
            AskGitHub
          </a>
          <span className="header-divider" aria-hidden="true">
            /
          </span>
          <span className="workspace-name">研究工作区</span>
          <div className="header-actions">
            {onFocus && (
              <button
                className="focus-tool"
                onClick={onFocus}
                aria-label="定位研究输入框"
              >
                <Search size={15} />
                <span>定位到问题输入框</span>
                <kbd>/</kbd>
              </button>
            )}
            <button className="help" onClick={onHelp} aria-label="使用指南">
              <CircleHelp size={17} />
            </button>
          </div>
        </div>
        <nav aria-label="主导航">
          {navigation.map(([key, label, Icon]) => (
            <button
              key={key}
              className={(study ? 'explore' : route) === key ? 'active' : ''}
              aria-current={
                (study ? 'explore' : route) === key ? 'page' : undefined
              }
              onClick={() => navigate(key)}
            >
              <Icon size={16} />
              {label}
              {key === 'saved' && savedCount > 0 && <small>{savedCount}</small>}
            </button>
          ))}
        </nav>
      </header>
      <main
        id="content"
        tabIndex={-1}
        className={'shell ' + (study ? 'study' : '')}
      >
        {children}
      </main>
    </div>
  )
}
export function AgentActivity({ events, live = false }) {
  if (!events?.length) return null
  return (
    <details className="agent-activity" open={live || undefined}>
      <summary>
        <Activity size={15} />
        Agent 活动 <span className="counter">{events.length}</span>
      </summary>
      <ol>
        {events.map((event) => (
          <li key={event.stage}>
            <span className="activity-node" aria-hidden="true" />
            <div>
              <strong>{event.label}</strong>
              {(event.queries?.length > 0 || event.scope?.length > 0) && (
                <div className="chips">
                  {(event.queries?.length ? event.queries : event.scope).map(
                    (q) => (
                      <code key={q}>{q}</code>
                    ),
                  )}
                </div>
              )}
            </div>
            <time>
              {new Date(event.at).toLocaleTimeString('zh-CN', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </time>
          </li>
        ))}
      </ol>
    </details>
  )
}
export function ReportIndex({ repos, onFollow }) {
  function jump(name) {
    const card = document.getElementById('card-' + name)
    card?.focus({ preventScroll: true })
    card?.scrollIntoView({ block: 'start' })
  }
  return (
    <aside className="report-index">
      <h2>
        <BookOpen size={16} />
        本轮候选
      </h2>
      <ol>
        {repos.map((r) => (
          <li key={r.name}>
            <button onClick={() => jump(r.name)}>{r.name}</button>
          </li>
        ))}
      </ol>
      <button className="secondary" onClick={onFollow}>
        <Bot size={16} />
        追问这些候选
      </button>
    </aside>
  )
}
export function ResearchHistory({ history, navigate }) {
  return (
    history.length > 0 && (
      <section className="aside-section">
        <h2>
          <History size={16} />
          最近研究
        </h2>
        <ul className="recent">
          {history.slice(0, 3).map((s) => (
            <li key={s.id}>
              <button onClick={() => navigate('study/' + s.id)}>
                <FileText size={15} />
                <span>{s.title}</span>
                <ChevronRight size={14} />
              </button>
            </li>
          ))}
        </ul>
      </section>
    )
  )
}
