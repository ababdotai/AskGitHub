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
  Lightbulb,
  X,
} from 'lucide-react'

export const examples = [
  {
    name: '在本地运行大模型',
    description: '寻找适合个人电脑的本地推理工具。',
    question:
      '我想在个人电脑上离线运行大语言模型，有哪些本地推理工具？请比较上手难度和硬件要求。',
    Icon: Workflow,
  },
  {
    name: '搭建自托管知识库',
    description: '比较部署方式、数据掌控与协作能力。',
    question:
      '为小团队找一款可自托管的开源知识库。比较部署方式、数据导出和多人协作能力。',
    Icon: Layers3,
  },
  {
    name: '升级我的终端工具',
    description: '发现适合日常开发的命令行项目。',
    question:
      '有哪些用 Rust 编写、适合日常开发的终端工具？请说明各自解决的问题与使用场景。',
    Icon: SquareTerminal,
  },
]
export function Examples({ onRun }) {
  return (
    <section className="aside-section starters">
      <h2>
        <Lightbulb size={17} />
        研究范例
      </h2>
      <div className="examples">
        {examples.map(({ name, description, question, Icon }) => (
          <button
            className="example"
            key={name}
            onClick={() => onRun(question)}
          >
            <Icon size={17} />
            <span>
              <strong>{name}</strong>
              <span className="ex-desc">{description}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}
export function Composer({
  value,
  setValue,
  onSubmit,
  scope = false,
  inputRef,
}) {
  const ref = useRef(null)
  return (
    <form
      className="composer"
      onSubmit={(e) => {
        e.preventDefault()
        if (value.trim()) onSubmit(value.trim())
        else (inputRef || ref).current?.focus()
      }}
    >
      <label
        className="field-title"
        htmlFor={scope ? 'follow-question' : 'new-question'}
      >
        <GitFork size={16} />
        {scope ? '追问当前候选' : '研究问题'}
      </label>
      <textarea
        id={scope ? 'follow-question' : 'new-question'}
        ref={inputRef || ref}
        rows={2}
        maxLength={800}
        aria-label={scope ? '追问当前候选' : '研究问题'}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (!e.nativeEvent.isComposing && e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            e.currentTarget.form.requestSubmit()
          }
        }}
        placeholder={
          scope
            ? '围绕这些候选继续问，例如「哪些支持离线使用？」'
            : '例如：我想给小团队搭建一个可自托管的知识库，应该选哪个项目？'
        }
      />
      <div className="composer-bar">
        <span>
          <Github size={15} />
          {scope ? '当前候选仓库' : 'GitHub 公共仓库'}
        </span>
        <button disabled={!value.trim()} className="run">
          {scope ? '继续研究' : '开始研究'}
          <CornerDownLeft size={15} />
        </button>
      </div>
    </form>
  )
}
export const githubUrl = (name) => 'https://github.com/' + name
const count = (n) =>
  new Intl.NumberFormat('en', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(n)
export function Language({ name }) {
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
      {name || '未标注'}
    </span>
  )
}
function RepoMark({ name }) {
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
  return (
    <button
      onClick={() => toggle(repo)}
      className={'icon-button save ' + (saved ? 'is-saved' : '')}
      aria-pressed={saved}
      aria-label={(saved ? '取消收藏 ' : '收藏 ') + repo.name}
      title={saved ? '取消收藏' : '收藏仓库'}
    >
      <Bookmark size={17} fill={saved ? 'currentColor' : 'none'} />
    </button>
  )
}
export function RepoList({ repos, saved, toggle }) {
  return (
    <div className="repo-list">
      {repos.map((repo) => (
        <article className="repo-line" key={repo.name}>
          <RepoMark name={repo.name} />
          <div className="repo-identity">
            <a href={githubUrl(repo.name)} target="_blank" rel="noreferrer">
              {repo.name}
            </a>
            <p>{repo.description}</p>
            <div className="repo-facts">
              <Language name={repo.language} />
              <span className="stars" title={String(repo.stars)}>
                <Star size={14} />
                {count(repo.stars)}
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
export function ResultCard({ repo, saved, toggle, selected, select, full }) {
  const insight = repo.insight
  const source = insight?.source || (repo.excerpt ? 'README' : 'Description')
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
              {count(repo.stars)}
            </span>
            <span>{repo.license || '许可待确认'}</span>
          </div>
        </div>
        <Save repo={repo} toggle={toggle} saved={saved} />
      </div>
      <p className="reason">
        {insight?.reason || repo.description || '仓库未提供项目描述。'}
      </p>
      {insight?.caveat && (
        <p className="caveat">
          <b>待核实</b>
          {insight.caveat}
        </p>
      )}
      <details className="evidence">
        <summary>{insight ? '查看引用原文' : '查看仓库资料'}</summary>
        {!repo.excerpt && <p>本轮未取得可用的 README 摘录。</p>}
        <blockquote>
          {insight?.quote ||
            repo.excerpt ||
            repo.description ||
            '暂未取得可用摘录。'}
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
        加入对比
      </label>
    </article>
  )
}
export function Modal({ title, close, children }) {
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
          <button className="icon-button" onClick={close} aria-label="关闭">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Comparison({ repos }) {
  const fields = [
    ['主要语言', (r) => r.language],
    ['许可证', (r) => r.license],
    ['Star', (r) => r.stars.toLocaleString()],
    ['最近推送', (r) => r.pushed?.slice(0, 10)],
    ['匹配依据', (r) => r.insight?.reason || r.description],
    ['待核实', (r) => r.insight?.caveat || '请查阅仓库文档'],
  ]
  return (
    <div className="compare-scroll">
      <table>
        <thead>
          <tr>
            <th>维度</th>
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
                <td key={r.name}>{get(r) || '未标注'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
