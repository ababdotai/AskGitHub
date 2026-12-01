// Stable keys allow the interface to relabel in-flight events and saved warnings.
const messages = {
  connecting: ['正在连接检索服务', 'Connecting to search'],
  planning: ['正在拆解目标与选型条件', 'Identifying the goal and criteria'],
  refreshing: [
    '正在更新上轮候选仓库',
    'Refreshing the shortlisted repositories',
  ],
  searching: [
    '正在搜索 GitHub 公共仓库',
    'Searching public GitHub repositories',
  ],
  searchFailed: ['检索请求未成功', 'Search requests failed'],
  reading: ['正在读取候选的 README', 'Reading candidate READMEs'],
  analyzing: [
    '正在对照原文核查匹配理由',
    'Checking matches against the sources',
  ],
  noQueries: [
    '未取得模型检索式，本轮使用关键词检索。',
    'No model queries were available. Using keyword search.',
  ],
  noScopePlan: [
    '模型拆解暂不可用，沿用原问题核查。',
    'Planning is unavailable. Checking the original query.',
  ],
  noPlan: [
    '模型规划不可用，本轮使用关键词检索。',
    'Planning is unavailable. Using keyword search.',
  ],
  partial: [
    '部分 GitHub 请求失败，仅展示成功获取的候选。',
    'Some GitHub requests failed. Showing the candidates retrieved.',
  ],
  noCitations: [
    '部分候选缺少可核对的模型引文，已保留原始资料。',
    'Some candidates lack verifiable citations. Their sources are available.',
  ],
  noAnalysis: [
    '模型解读暂不可用，已保留 GitHub 资料。',
    'AI analysis is unavailable. GitHub sources are available.',
  ],
  limited: [
    'GitHub 暂时限制了请求，请稍后再试，或检查服务端 token 的配额。',
    'GitHub rate limit reached. Try again later or check the server token quota.',
  ],
  offline: [
    '暂时无法连接 GitHub，请重新运行这次检索。',
    'Could not reach GitHub. Please retry the search.',
  ],
  unavailable: [
    '检索服务暂时不可用，请重试。',
    'Search is temporarily unavailable. Please try again.',
  ],
  incomplete: [
    '连接中断，未收到完整检索结果。',
    'The connection closed before the results arrived.',
  ],
  stopped: ['检索已停止。', 'Search stopped.'],
}
export function statusText(key, locale, details = {}) {
  const en = locale === 'en'
  if (key === 'source')
    return (
      (details.available
        ? en
          ? 'Read '
          : '已读取 '
        : en
          ? 'No excerpt · '
          : '未取得可用摘录 · ') + details.name
    )
  if (key === 'githubError')
    return en
      ? `GitHub request failed (${details.code}).`
      : `GitHub 请求失败（${details.code}）。`
  return messages[key]?.[en ? 1 : 0]
}
// Older local histories contain display text without machine-readable keys.
export function displayStatus(event, locale) {
  if (!event) return ''
  if (event.statusKey)
    return statusText(event.statusKey, locale, event) || event.label
  if (event.stage === 'source') return statusText('source', locale, event)
  if (event.stage === 'plan') return statusText('planning', locale)
  if (event.stage === 'read') {
    const count = event.label?.match(/^正在读取 (\d+) 个候选的 README$/)?.[1]
    if (count && locale === 'en')
      return `Reading READMEs for ${count} candidates`
  }
  const key = Object.keys(messages).find((k) =>
    messages[k].includes(event.label),
  )
  return key ? statusText(key, locale) : event.label
}
