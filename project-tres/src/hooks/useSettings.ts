import { useEffect, useState } from 'react'
import { loadSettings, saveSettings, type Settings } from '../ui/settings'

/** Settings state that is remembered in the browser between visits. */
export function useSettings(): [Settings, (settings: Settings) => void] {
  const [settings, setSettings] = useState(() => loadSettings())
  useEffect(() => saveSettings(settings), [settings])
  return [settings, setSettings]
}
