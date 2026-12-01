import { displayTitle } from './sample-search'
import { displayStatus } from '../shared/search-status.mjs'
import { useLocale } from './Locale'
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

const navigation = (t) => [
  ['explore', t('探索', 'Explore'), Compass],
  ['saved', t('收藏', 'Saved'), Bookmark],
  ['history', t('检索历史', 'Search history'), History],
]

export function Workspace({
  route,
  navigate,
  savedCount,
  onHelp,
  onFocus,
  children,
}) {
  const { t, locale, setLocale } = useLocale()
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
        {t('跳至主要内容', 'Skip to main content')}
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
            <img src="/brand/swift.png" alt="" width="40" height="40" />
            <span>AskGitHub</span>
          </a>
          <span className="header-divider" aria-hidden="true">
            /
          </span>
          <span className="workspace-name">
            {t('Agentic 检索', 'Agentic Search')}
          </span>
          <nav aria-label={t('主导航', 'Main navigation')}>
            {navigation(t).map(([key, label, Icon]) => (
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
                {key === 'saved' && savedCount > 0 && (
                  <small>{savedCount}</small>
                )}
              </button>
            ))}
          </nav>
          <div className="header-actions">
            {onFocus && (
              <button
                className="focus-tool"
                onClick={onFocus}
                aria-label={t('定位检索输入框', 'Focus search input')}
              >
                <Search size={15} />
                <span>{t('定位到问题输入框', 'Focus search input')}</span>
                <kbd>/</kbd>
              </button>
            )}
            <button
              className="help"
              onClick={onHelp}
              aria-label={t('使用指南', 'How to use AskGitHub')}
            >
              <CircleHelp size={17} />
            </button>
            <div
              className="locale-switch"
              role="group"
              aria-label={t('界面语言', 'Interface language')}
            >
              <button
                type="button"
                lang="zh-CN"
                aria-label="中文"
                aria-pressed={locale === 'zh'}
                onClick={() => setLocale('zh')}
              >
                中文
              </button>
              <button
                type="button"
                lang="en"
                aria-label="English"
                aria-pressed={locale === 'en'}
                onClick={() => setLocale('en')}
              >
                EN
              </button>
            </div>
          </div>
        </div>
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
export function AgentActivity({ events }) {
  const { t, locale, dateLocale } = useLocale()
  if (!events?.length) return null
  return (
    <details className="agent-activity" open>
      <summary>
        <Activity size={15} />
        {t('Agent 活动', 'Agent activity')}{' '}
        <span className="counter">{events.length}</span>
      </summary>
      <ol>
        {events.map((event, index) => (
          <li key={index}>
            <span className="activity-node" aria-hidden="true" />
            <div>
              <strong>{displayStatus(event, locale)}</strong>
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
              {new Date(event.at).toLocaleTimeString(dateLocale, {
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
  const { t } = useLocale()
  function jump(name) {
    const card = document.getElementById('card-' + name)
    card?.focus({ preventScroll: true })
    card?.scrollIntoView({ block: 'start' })
  }
  return (
    <aside className="report-index">
      <h2>
        <BookOpen size={16} />
        {t('本轮候选', 'This shortlist')}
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
        {t('追问这些候选', 'Ask about these projects')}
      </button>
    </aside>
  )
}
export function ResearchHistory({ history, navigate }) {
  const { t, locale } = useLocale()
  return (
    history.length > 0 && (
      <section className="aside-section">
        <h2>
          <History size={16} />
          {t('最近检索', 'Recent searches')}
        </h2>
        <ul className="recent">
          {history.slice(0, 3).map((s) => (
            <li key={s.id}>
              <button onClick={() => navigate('study/' + s.id)}>
                <FileText size={15} />
                <span>{displayTitle(s, locale)}</span>
                <ChevronRight size={14} />
              </button>
            </li>
          ))}
        </ul>
      </section>
    )
  )
}
