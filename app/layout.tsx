import { Navigation } from '@/components/navigation'
import { Arcade } from '@/components/arcade'
import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import '@fontsource-variable/dm-sans/wght.css'
import '@fontsource/anton/latin-400.css'
import '@fontsource/bangers/latin-400.css'
import './globals.css'
import './details.css'
import './theme.css'
import './atmosphere.css'
import './ninja.css'
import '@fontsource-variable/inter-tight/wght.css'
import './store.css'
import './reading.css'
import './pulse.css'
import './channels.css'
import './ink.css'
import { MotionProvider, Atmosphere } from '@/components/motion'
import { cookieName, decode } from '@/lib/library'
import { ReaderProvider } from '@/components/reader'
import { Footer, Header } from '@/components/header'
import { DialogLayer } from '@/components/dialogs'

export const metadata: Metadata = {
  icons: { icon: '/inky.svg' },
  title: { default: 'Comic Theorem — Discover comics & manga', template: '%s · Comic Theorem' },
  description:
    'Find your next comic or manga, explore handpicked collections and keep track of every volume in your library.',
  alternates: { types: { 'application/rss+xml': '/feed.xml' } },
}
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const jar = await cookies()
  const reader = decode(jar.get(cookieName)?.value)
  const light = jar.get('ct-theme')?.value === 'light'
  return (
    <html lang="en" data-theme={light ? 'light' : 'dark'}>
      <body>
        <MotionProvider>
          <ReaderProvider cloud={!!process.env.DATABASE_URL} initial={reader}>
            <Atmosphere />
            <a className="skip" href="#main">
              Skip to content
            </a>
            <Header light={light} />
            <main id="main" className="wrap">
              {children}
            </main>
            <Footer />
            <DialogLayer />
            <Arcade />
            <Navigation />
          </ReaderProvider>
        </MotionProvider>
      </body>
    </html>
  )
}
