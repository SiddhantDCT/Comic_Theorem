'use client'
import { useEffect, useState } from 'react'
export function useRemoteVersion(...keys: string[]) {
  const [version, set] = useState(0)
  const watch = JSON.stringify(keys)
  useEffect(() => {
    const watched: string[] = JSON.parse(watch)
    function change(event: Event) {
      const key = event instanceof StorageEvent ? event.key : (event as CustomEvent<string>).detail
      if (key && watched.includes(key)) set((n) => n + 1)
    }
    window.addEventListener('storage', change)
    window.addEventListener('remote-document', change)
    return () => {
      window.removeEventListener('storage', change)
      window.removeEventListener('remote-document', change)
    }
  }, [watch])
  return version
}
