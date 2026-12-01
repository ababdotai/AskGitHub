import React, {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
} from 'react'

const LocaleContext = createContext(null)
const storageKey = 'askgithub.locale'
const chinese = (zh) => zh
const english = (_, en) => en

export function LocaleProvider({ children }) {
  const [locale, setLocale] = useState(() => {
    try {
      return localStorage.getItem(storageKey) === 'en' ? 'en' : 'zh'
    } catch {
      return 'zh'
    }
  })
  const t = locale === 'en' ? english : chinese
  const dateLocale = locale === 'en' ? 'en-US' : 'zh-CN'
  useLayoutEffect(() => {
    document.documentElement.lang = dateLocale
    document.title = t('AskGitHub · Agentic 检索', 'AskGitHub · Agentic Search')
    document.querySelector('meta[name="description"]').content = t(
      '用自然语言检索 GitHub 仓库，核查依据，比较候选项目。',
      'Search GitHub repositories in natural language, inspect the evidence, and compare candidates.',
    )
    try {
      localStorage.setItem(storageKey, locale)
    } catch {
      /* Session-only preference. */
    }
  }, [locale, dateLocale, t])
  return (
    <LocaleContext.Provider value={{ locale, setLocale, t, dateLocale }}>
      {children}
    </LocaleContext.Provider>
  )
}

export const useLocale = () => useContext(LocaleContext)
