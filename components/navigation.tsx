'use client'
import { useLayoutEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Ninja } from './ninja'

export function Navigation() {
  const pathname = usePathname()
  const [visible, setVisible] = useState(false)
  useLayoutEffect(() => {
    let start = 0,
      expire = 0
    function reset() {
      clearTimeout(start)
      clearTimeout(expire)
      setVisible(false)
    }
    function pending(event: Event) {
      reset()
      if ((event as CustomEvent<string>).detail === pathname || document.querySelector('dialog[open]')) return
      start = window.setTimeout(() => setVisible(true), 180)
      expire = window.setTimeout(reset, 20000)
    }
    window.addEventListener('comic:navigate', pending)
    window.addEventListener('pageshow', reset)
    return () => {
      reset()
      window.removeEventListener('comic:navigate', pending)
      window.removeEventListener('pageshow', reset)
    }
  }, [pathname])
  return visible ? (
    <div className="route-wait">
      <Ninja />
    </div>
  ) : null
}
