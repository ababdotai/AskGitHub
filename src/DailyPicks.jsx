import React, { useEffect, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  MessageSquareText,
  NotebookText,
} from 'lucide-react'
import catalog from './catalog.json'
import { useLocale } from './Locale'
import { Modal, RepoMark, Save, githubUrl } from './ui'
import { dailyGuides, localDay, reviewedOn } from './recommendations'

function useEditionDay() {
  const [day, setDay] = useState(() => localDay(new Date()))
  useEffect(() => {
    const now = new Date()
    const midnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
    )
    const refresh = () => setDay(localDay(new Date()))
    refresh()
    const timer = setTimeout(refresh, midnight.getTime() - now.getTime() + 50)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [day])
  return day
}

const previewCaptions = {
  uv: [['从锁文件同步环境', 'Sync from the lockfile'], 'uv sync --locked'],
  ollama: [['本机聊天接口', 'Local chat endpoint'], 'POST /api/chat'],
  supabase: [['启动本地服务栈', 'Start the local stack'], 'supabase start'],
  zed: [['实时协同编辑', 'Edit together live'], 'main.rs'],
  duckdb: [
    ['直接查询 Parquet', 'Query Parquet in place'],
    "FROM 'events.parquet'",
  ],
  fd: [['按扩展名找文件', 'Find files by extension'], 'fd -e md'],
}

function ProjectPreview({ theme }) {
  const { t } = useLocale()
  const [label, code] = previewCaptions[theme]
  return (
    <figure className="project-preview">
      <img
        alt=""
        src={'/art/' + theme + '.webp'}
        width="400"
        height="400"
        decoding="async"
      />
      <figcaption>
        <span>{t(...label)}</span>
        <code>{code}</code>
      </figcaption>
    </figure>
  )
}

function ReadingNotes({ guide, onClose, onAsk }) {
  const { t } = useLocale()
  return (
    <Modal
      title={t('选型笔记', 'Adoption notes') + ' · ' + guide.name}
      close={onClose}
    >
      <section className="reading-notes">
        <h3>{t(...guide.title)}</h3>
        <dl>
          <div>
            <dt>{t('适用场景', 'When it fits')}</dt>
            <dd>{t(...guide.fit)}</dd>
          </div>
          <div>
            <dt>{t('先试这一步', 'Try it first')}</dt>
            <dd>
              {t(...guide.first)}
              {guide.example && (
                <pre>
                  <code>{guide.example}</code>
                </pre>
              )}
            </dd>
          </div>
          <div>
            <dt>{t('采用前确认', 'Before adopting')}</dt>
            <dd>{t(...guide.tradeoff)}</dd>
          </div>
        </dl>
        <div className="note-evidence">
          <h4>
            <BookOpen size={15} />
            {t('判断依据', 'Supporting documentation')}
          </h4>
          <div>
            {guide.sources.map((source) => (
              <a
                key={source.url}
                href={source.url}
                target="_blank"
                rel="noreferrer"
              >
                {t(...source.label)}
                <ArrowUpRight size={13} />
              </a>
            ))}
          </div>
          <small>
            {t('文档核对日期', 'Sources checked')}{' '}
            <time dateTime={reviewedOn}>{reviewedOn}</time>
          </small>
        </div>
        <button className="primary" onClick={() => onAsk(guide)}>
          <MessageSquareText size={16} />
          {t('针对我的场景追问', 'Ask about my use case')}
        </button>
      </section>
    </Modal>
  )
}

export function DailyPicks({ saved, toggle, onAsk }) {
  const { t, dateLocale } = useLocale()
  const day = useEditionDay()
  const edition = new Date(day * 86400000)
  const [open, setOpen] = useState(null)
  const [view, setView] = useState('fit')
  return (
    <section className="daily-picks" aria-labelledby="daily-heading">
      <div className="daily-heading">
        <h2 id="daily-heading">{t('今日推荐', 'Today’s picks')}</h2>
        <div className="daily-controls">
          <div
            className="reading-switch"
            role="group"
            aria-label={t('推荐阅读角度', 'Reading view')}
          >
            <button
              aria-pressed={view === 'fit'}
              onClick={() => setView('fit')}
            >
              {t('选型速览', 'Project fit')}
            </button>
            <button
              aria-pressed={view === 'try'}
              onClick={() => setView('try')}
            >
              {t('如何上手', 'First steps')}
            </button>
          </div>
          <time dateTime={edition.toISOString().slice(0, 10)}>
            <CalendarDays size={15} />
            {edition.toLocaleDateString(dateLocale, {
              timeZone: 'UTC',
              weekday: 'short',
              month: 'long',
              day: 'numeric',
            })}
          </time>
        </div>
      </div>
      <div className="daily-grid">
        {dailyGuides(day).map((guide) => {
          const repo = catalog.repos.find((r) => r.name === guide.name)
          return (
            <article
              className={'pick-card pick-' + guide.theme}
              key={guide.name}
            >
              <div className="pick-identity">
                <a href={githubUrl(repo.name)} target="_blank" rel="noreferrer">
                  <RepoMark name={repo.name} />
                  <span>{repo.name}</span>
                </a>
                <Save
                  repo={repo}
                  saved={saved.some((r) => r.name === repo.name)}
                  toggle={toggle}
                />
              </div>
              <ProjectPreview theme={guide.theme} />
              <div className="pick-copy">
                <div className="pick-topic">{t(...guide.topic)}</div>
                <h3>{t(...guide.title)}</h3>
                {view === 'fit' ? (
                  <>
                    <p>{t(...guide.fit)}</p>
                    <div className="pick-consider">
                      <strong>{t('采用前', 'Before you adopt')}</strong>{' '}
                      {t(...guide.tradeoff)}{' '}
                      <a
                        className="pick-citation"
                        href={guide.sources.at(-1).url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={
                          t(
                            '查看采用前提的依据',
                            'Source for this consideration',
                          ) +
                          ' · ' +
                          repo.name
                        }
                      >
                        <BookOpen size={12} />
                        {t('依据', 'Source')}
                      </a>
                    </div>
                  </>
                ) : (
                  <>
                    <p>{t(...guide.first)}</p>
                    {guide.example && (
                      <code className="try-example">{guide.example}</code>
                    )}
                    <a
                      className="try-doc"
                      href={guide.sources[0].url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {t('项目文档', 'Project docs')}
                      <ArrowUpRight size={12} />
                    </a>
                  </>
                )}
              </div>
              <div className="pick-footer">
                <button
                  className="notes-button"
                  onClick={() => setOpen(guide)}
                  aria-label={
                    t('打开选型笔记', 'Read adoption notes') + ' · ' + repo.name
                  }
                >
                  <NotebookText size={15} />
                  {t('选型笔记', 'Adoption notes')}
                  <ArrowRight size={14} />
                </button>
                <button
                  className="ask-pick"
                  onClick={() => onAsk(guide.name, t(...guide.question))}
                  aria-label={t('问 Agent', 'Ask Agent') + ' · ' + repo.name}
                >
                  <MessageSquareText size={14} />
                  {t('问 Agent', 'Ask Agent')}
                </button>
              </div>
            </article>
          )
        })}
      </div>
      {open && (
        <ReadingNotes
          guide={open}
          onClose={() => setOpen(null)}
          onAsk={(guide) => {
            setOpen(null)
            onAsk(guide.name, t(...guide.question))
          }}
        />
      )}
    </section>
  )
}
