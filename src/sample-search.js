import sampleStudy from './sample-study.json'

// Both languages describe the same recorded search. Evidence, ranks and timestamps
// come directly from the snapshot and are never translated.
const original = sampleStudy.rounds[0]
const question =
  'I want to find local files by name in the terminal. The project must be written in Rust. Compare the installation options.'
const criteria = {
  C1: 'Written in Rust',
  C2: 'Finds local files by name',
  C3: 'Installation options',
}
const summaries = {
  'sharkdp/fd': {
    reason:
      'Written in Rust, fd finds local files by name and offers several installation options.',
    C2: 'The README describes finding filesystem entries and shows a filename pattern in the fd command.',
    C3: 'The README lists several installation methods, including apt and Cargo.',
  },
  'BurntSushi/ripgrep': {
    reason:
      'Written in Rust. Its main purpose is recursively searching file contents with regular expressions.',
    C2: 'The README describes line-oriented pattern matching in file contents.',
    C3: 'The README lists Homebrew and Cargo installation options.',
  },
  'ftrvxmtrx/fd': {
    reason:
      'Written in Go, this library passes file descriptors between processes.',
    C2: 'The description covers file descriptor passing between processes.',
  },
  'phiresky/ripgrep-all': {
    reason:
      'Written in Rust. It searches the contents of several file formats.',
    C2: 'The README describes searching for regular expressions inside PDFs and Office documents.',
    C3: 'The README lists Chocolatey, Scoop, and Homebrew installation options.',
  },
  'forkingdog/UITableView-FDTemplateLayoutCell': {
    reason:
      'An Objective-C library for calculating cell heights in iOS tables.',
    C2: 'The description identifies it as a UITableViewCell height calculation library.',
  },
}
function translateRepo(repo) {
  const copy = summaries[repo.name]
  return {
    ...repo,
    insight: { ...repo.insight, reason: copy.reason, caveat: '' },
    checks: repo.checks.map((check) => ({
      ...check,
      note:
        check.criterion === 'C1'
          ? `Requested Rust. GitHub reports ${repo.language}.`
          : copy[check.criterion] || '',
    })),
  }
}
const englishRound = {
  ...original,
  locale: 'en',
  question,
  brief: {
    ...original.brief,
    goal: 'Compare Rust terminal tools for finding files by name and check how to install them.',
    criteria: original.brief.criteria.map((c) => ({
      ...c,
      label: criteria[c.id],
    })),
  },
  conclusion: {
    ...original.conclusion,
    text: 'Use sharkdp/fd to find files by name. It offers several installation methods. The other Rust tools inspected focus on searching file contents.',
  },
  repos: original.repos.map(translateRepo),
  screened: original.screened.map(translateRepo),
}
export function displayRound(round, locale) {
  if (
    round?.at === original.at &&
    [original.question, question].includes(round.question)
  )
    return locale === 'en' ? englishRound : original
  return round
}
export function displayTitle(study, locale) {
  return locale === 'en' &&
    study.title === original.question &&
    study.rounds.some((r) => r.at === original.at)
    ? question
    : study.title
}
export default sampleStudy
