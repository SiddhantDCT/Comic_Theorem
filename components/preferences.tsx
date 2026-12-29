'use client'
import { useEffect, useState } from 'react'
import { useReader } from './reader'
type Preferences = { enabled: boolean; hidden: string[] }
const initial: Preferences = { enabled: true, hidden: [] }
export function usePreferences() {
  const { user, notify, ready } = useReader()
  const key = 'ct-preferences-' + (user?.uid || 'guest')
  const [data, set] = useState<{ key: string; prefs: Preferences }>()
  useEffect(() => {
    if (!ready) return
    function load() {
      try {
        const prefs = JSON.parse(localStorage.getItem(key) || 'null')
        set({
          key,
          prefs: typeof prefs?.enabled === 'boolean' && Array.isArray(prefs.hidden) ? prefs : initial,
        })
      } catch {
        set({ key, prefs: initial })
      }
    }
    load()
    window.addEventListener('account-change', load)
    window.addEventListener('storage', load)
    return () => {
      window.removeEventListener('account-change', load)
      window.removeEventListener('storage', load)
    }
  }, [ready, key])
  function save(prefs: Preferences) {
    try {
      localStorage.setItem(key, JSON.stringify(prefs))
      window.dispatchEvent(new Event('account-change'))
      window.dispatchEvent(new Event('account-edit'))
    } catch {
      notify('Unable to save preferences.', true)
    }
  }
  return { prefs: data?.key === key ? data.prefs : initial, save }
}
export function PreferencesPanel() {
  const { prefs, save } = usePreferences()
  return (
    <div className="sync-bar">
      <label>
        <input
          type="checkbox"
          checked={prefs.enabled}
          onChange={(e) => save({ ...prefs, enabled: e.target.checked })}
        />{' '}
        Personalize For you from library activity
      </label>
      {!!prefs.hidden.length && (
        <button className="btn" onClick={() => save({ ...prefs, hidden: [] })}>
          Restore hidden picks ({prefs.hidden.length})
        </button>
      )}
    </div>
  )
}
