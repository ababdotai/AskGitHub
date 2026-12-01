import catalog from './catalog.json'
import { useLocale } from './Locale'
import React, { useEffect, useRef } from 'react'
import {
  ArrowUpRight,
  CornerDownLeft,
  GitFork,
  BookOpen,
  Bookmark,
  Github,
  Layers3,
  Star,
  SquareTerminal,
  Workflow,
  Database,
  ArrowUp,
  X,
} from 'lucide-react'

const prompts = [
  {
    title: ['本地大模型', 'Local LLMs'],
    question: [
      '我想在个人电脑上离线运行大语言模型，有哪些本地推理工具？请比较上手难度和硬件要求。',
      'Which tools can run a large language model offline on my computer? Compare ease of setup and hardware requirements.',
    ],
    icon: Workflow,
  },
  {
    title: ['自托管知识库', 'Self-hosted wikis'],
    question: [
      '为小团队找一款可自托管的开源知识库。比较部署方式、数据导出和多人协作能力。',
      'Find a self-hosted, open-source knowledge base for a small team. Compare deployment, data export, and collaboration.',
    ],
    icon: Layers3,
  },
  {
    title: ['Rust 终端工具', 'Rust CLI tools'],
    question: [
      '有哪些用 Rust 编写、适合日常开发的终端工具？请说明各自解决的问题与使用场景。',
      'Which terminal tools written in Rust are useful for everyday development? Explain each tool’s purpose and when to use it.',
    ],
    icon: SquareTerminal,
  },
  {
    title: ['本地数据分析', 'Local analytics'],
    question: [
      '我想直接在 Python 中用 SQL 分析本地 Parquet 文件。哪些项目可以做到，又该如何保存分析结果？',
      'Which projects let me query local Parquet files with SQL from Python, and how can I save the results?',
    ],
    icon: Database,
  },
]
export function PromptSuggestions({ draft, onPick }) {
  const { t } = useLocale()
  return (
    <div
      className="prompt-suggestions"
      role="group"
      aria-label={t('推荐检索场景', 'Suggested search scenarios')}
    >
      {prompts.map(({ title, question, icon: Icon }) => (
        <button
          type="button"
          className="prompt-chip"
          key={title[1]}
          aria-pressed={question.includes(draft)}
          onClick={() => onPick(t(...question))}
        >
          <Icon size={15} aria-hidden="true" />
          {t(...title)}
        </button>
      ))}
    </div>
  )
}
export function Composer({
  value,
  setValue,
  onSubmit,
  scope = false,
  inputRef,
}) {
  const { t } = useLocale()
  const ref = useRef(null)
  return (
    <form
      className={scope ? 'composer' : 'composer launch-composer'}
      onSubmit={(e) => {
        e.preventDefault()
        if (value.trim()) onSubmit(value.trim())
        else (inputRef || ref).current?.focus()
      }}
    >
      {scope && (
        <label
          className="field-title"
          htmlFor={scope ? 'follow-question' : 'new-question'}
        >
          <GitFork size={16} />
          {t('追问当前候选', 'Ask about these candidates')}
        </label>
      )}
      <textarea
        id={scope ? 'follow-question' : 'new-question'}
        ref={inputRef || ref}
        rows={2}
        maxLength={800}
        aria-label={
          scope
            ? t('追问当前候选', 'Ask about these candidates')
            : t('检索问题', 'Search query')
        }
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (
            !e.nativeEvent.isComposing &&
            e.nativeEvent.keyCode !== 229 &&
            e.key === 'Enter' &&
            !e.shiftKey
          ) {
            e.preventDefault()
            e.currentTarget.form.requestSubmit()
          }
        }}
        placeholder={
          scope
            ? t(
                '围绕这些候选继续问，例如「哪些支持离线使用？」',
                'Ask about these projects, e.g. “Which ones work offline?”',
              )
            : t(
                '例如：我想给小团队搭建一个可自托管的知识库，应该选哪个项目？',
                'For example, which self-hosted knowledge base would work for a small team?',
              )
        }
      />
      <div className="composer-bar">
        <span>
          <Github size={15} />
          {scope
            ? t('当前候选仓库', 'Current candidates')
            : t('GitHub 公共仓库', 'Public GitHub repositories')}
        </span>
        <button disabled={!value.trim()} className="run">
          {scope ? t('继续检索', 'Search again') : t('开始检索', 'Search')}
          {scope ? (
            <CornerDownLeft size={15} />
          ) : (
            <ArrowUp size={17} aria-hidden="true" />
          )}
        </button>
      </div>
    </form>
  )
}
export const githubUrl = (name) => 'https://github.com/' + name
const count = (n, locale) =>
  new Intl.NumberFormat(locale, {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(n)
export function Language({ name }) {
  const { t } = useLocale()
  const colors = {
    Go: '#00a4bb',
    Rust: '#bd7958',
    TypeScript: '#4786c5',
    Python: '#5187b1',
    Swift: '#ec804c',
    JavaScript: '#d1ad36',
  }
  return (
    <span className="lang">
      <i style={{ background: colors[name] || '#829086' }} />
      {name || t('未标注', 'Not specified')}
    </span>
  )
}
export function RepoMark({ name }) {
  const owner = name.split('/')[0]
  const included = ['ollama', 'astral-sh', 'supabase', 'zed-industries']
  return included.includes(owner) ? (
    <img
      className="repo-mark"
      alt=""
      src={'/owners/' + owner + '.webp'}
      width="40"
      height="40"
    />
  ) : (
    <span className="repo-mark fallback" aria-hidden="true">
      <BookOpen size={19} />
    </span>
  )
}
export function Save({ repo, saved, toggle }) {
  const { t } = useLocale()
  return (
    <button
      onClick={() => toggle(repo)}
      className={'icon-button save ' + (saved ? 'is-saved' : '')}
      aria-pressed={saved}
      aria-label={
        (saved ? t('取消收藏 ', 'Unsave ') : t('收藏 ', 'Save ')) + repo.name
      }
      title={saved ? t('取消收藏', 'Unsave') : t('收藏仓库', 'Save repository')}
    >
      <Bookmark size={17} fill={saved ? 'currentColor' : 'none'} />
    </button>
  )
}
function repositoryDescription(repo, locale) {
  if (locale !== 'en') return repo.description
  // Earlier bookmarks predate the bilingual curated descriptions.
  return (
    repo.descriptionEn ||
    catalog.repos.find(
      (r) => r.name === repo.name && r.description === repo.description,
    )?.descriptionEn ||
    repo.description
  )
}
export function RepoList({ repos, saved, toggle }) {
  const { locale, dateLocale } = useLocale()
  return (
    <div className="repo-list">
      {repos.map((repo) => (
        <article className="repo-line" key={repo.name}>
          <RepoMark name={repo.name} />
          <div className="repo-identity">
            <a href={githubUrl(repo.name)} target="_blank" rel="noreferrer">
              {repo.name}
            </a>
            <p>{repositoryDescription(repo, locale)}</p>
            <div className="repo-facts">
              <Language name={repo.language} />
              <span className="stars" title={String(repo.stars)}>
                <Star size={14} />
                {count(repo.stars, dateLocale)}
              </span>
              {repo.license && repo.license !== 'NOASSERTION' && (
                <span>{repo.license}</span>
              )}
            </div>
          </div>
          <Save
            repo={repo}
            saved={saved.some((r) => r.name === repo.name)}
            toggle={toggle}
          />
        </article>
      ))}
    </div>
  )
}
export function ResultCard({
  repo,
  criteria,
  saved,
  toggle,
  selected,
  select,
  full,
}) {
  const { t, dateLocale } = useLocale()
  const insight = repo.insight
  const core = criteria?.find(
    (c) =>
      c.kind === 'must' &&
      c.field === 'content' &&
      repo.checks?.some(
        (check) => check.criterion === c.id && check.state === 'met',
      ),
  )
  const primaryCheck =
    core && repo.checks.find((check) => check.criterion === core.id)
  const source =
    primaryCheck?.source ||
    insight?.source ||
    (repo.excerpt ? 'README' : 'Description')
  const caveat = insight?.caveat?.trim()
  const showCaveat =
    caveat && !/^(?:无|暂无|无待核实事项|none|n\/a)[。.!！]?$/i.test(caveat)
  const sourceUrl =
    source === 'GitHub API'
      ? 'https://api.github.com/repos/' + repo.name
      : githubUrl(repo.name) + (source === 'README' ? '#readme' : '')
  return (
    <article tabIndex={-1} className="result-card" id={'card-' + repo.name}>
      <div className="result-title">
        <RepoMark name={repo.name} />
        <div>
          <a href={githubUrl(repo.name)} target="_blank" rel="noreferrer">
            {repo.name}
            <ArrowUpRight size={15} />
          </a>
          <div className="metadata">
            <Language name={repo.language} />
            <span>
              <Star size={13} />
              {count(repo.stars, dateLocale)}
            </span>
            <span>{repo.license || t('许可待确认', 'License unverified')}</span>
          </div>
        </div>
        <Save repo={repo} toggle={toggle} saved={saved} />
      </div>
      <p className="reason">
        {insight?.reason ||
          repo.description ||
          t('仓库未提供项目描述。', 'No repository description provided.')}
      </p>
      {showCaveat && (
        <p className="caveat">
          <b>{t('待核实', 'Unverified')}</b>
          {caveat}
        </p>
      )}
      <details className="evidence" open={repo.checks ? true : undefined}>
        <summary>
          {insight
            ? t('查看引用原文', 'View source excerpt')
            : t('查看仓库资料', 'View repository details')}
        </summary>
        {!repo.excerpt && (
          <p>
            {t(
              '本轮未取得可用的 README 摘录。',
              'No README excerpt was available for this round.',
            )}
          </p>
        )}
        <blockquote>
          {primaryCheck?.quote ||
            insight?.quote ||
            repo.excerpt ||
            repo.description ||
            t('暂未取得可用摘录。', 'No excerpt available.')}
        </blockquote>
        <a href={sourceUrl} target="_blank" rel="noreferrer">
          {source}
          <ArrowUpRight size={13} />
        </a>
      </details>
      <label className="compare-select">
        <input
          type="checkbox"
          checked={selected}
          disabled={!selected && full}
          onChange={() => select(repo.name)}
        />
        {t('加入对比', 'Add to comparison')}
      </label>
    </article>
  )
}
export function Modal({ title, close, children }) {
  const { t } = useLocale()
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    const trigger = document.activeElement
    dialog.showModal()
    return () => {
      dialog.close()
      if (trigger instanceof HTMLElement && trigger.isConnected)
        trigger.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
      aria-labelledby="dialog-title"
    >
      <div className="dialog-body">
        <div className="dialog-head">
          <h2 id="dialog-title">{title}</h2>
          <button
            className="icon-button"
            onClick={close}
            aria-label={t('关闭', 'Close')}
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Comparison({ repos }) {
  const { t, dateLocale } = useLocale()
  const fields = [
    [t('主要语言', 'Primary language'), (r) => r.language],
    [t('许可证', 'License'), (r) => r.license],
    ['Star', (r) => r.stars.toLocaleString(dateLocale)],
    [t('最近推送', 'Last push'), (r) => r.pushed?.slice(0, 10)],
    [
      t('匹配依据', 'Match rationale'),
      (r) => r.insight?.reason || r.description,
    ],
    [
      t('待核实', 'Unverified'),
      (r) =>
        r.insight?.caveat ||
        t('请查阅仓库文档', 'See repository documentation'),
    ],
  ]
  return (
    <div className="compare-scroll">
      <table>
        <thead>
          <tr>
            <th>{t('维度', 'Criterion')}</th>
            {repos.map((r) => (
              <th key={r.name}>
                <a href={githubUrl(r.name)} target="_blank" rel="noreferrer">
                  {r.name}
                </a>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {fields.map(([label, get]) => (
            <tr key={label}>
              <th>{label}</th>
              {repos.map((r) => (
                <td key={r.name}>{get(r) || t('未标注', 'Not specified')}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
