import { useCallback, useEffect, useState } from 'react'

const KEY = 'zzazz:theme'
const initial = () => {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch { /* ignore */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export const applyTheme = (t) => window.dispatchEvent(new CustomEvent('zzazz:theme', { detail: t }))

export function useTheme() {
  const [theme, setTheme] = useState(initial)
  useEffect(() => {
    const on = (e) => setTheme(e.detail === 'dark' ? 'dark' : 'light')
    window.addEventListener('zzazz:theme', on)
    return () => window.removeEventListener('zzazz:theme', on)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try { localStorage.setItem(KEY, theme) } catch { /* ignore */ }
  }, [theme])
  const toggle = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), [])
  return [theme, toggle]
}
