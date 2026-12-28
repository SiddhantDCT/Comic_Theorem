'use client'
import { Ninja } from '@/components/ninja'
import { useRef, useState, useEffect } from 'react'
import { BookOpen, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, X, Expand, RotateCw } from 'lucide-react'

type Props = { title: string; pages?: string[]; google?: string; cover: string }
export function Preview({ title, pages = [], google, cover }: Props) {
  const [open, setOpen] = useState(false)
  const sample = pages.length > 0 || google
  return (
    <>
      <button className={'btn ' + (sample ? 'sample' : '')} onClick={() => setOpen(true)}>
        {sample ? (
          <>
            <BookOpen size={18} />
            Read preview
          </>
        ) : (
          <>
            <Expand size={17} />
            View cover
          </>
        )}
      </button>
      {open && (
        <Reader
          title={title}
          pages={pages.length ? pages : [cover]}
          google={pages.length ? undefined : google}
          close={() => setOpen(false)}
          coverOnly={!sample}
        />
      )}
    </>
  )
}

function Reader({
  title,
  pages,
  google,
  close,
  coverOnly,
}: {
  title: string
  pages: string[]
  google?: string
  close: () => void
  coverOnly: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const touch = useRef(0)
  const [page, setPage] = useState(0)
  const [zoom, setZoom] = useState(false)
  const [retry, setRetry] = useState(0)
  const [failed, setFailed] = useState(false)
  const [pending, setPending] = useState(true)
  function turn(offset: number) {
    setPending(true)
    setPage((p) => Math.max(0, Math.min(pages.length - 1, p + offset)))
    setFailed(false)
  }
  useEffect(() => {
    const popup = ref.current!
    const old = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    popup.showModal()
    return () => {
      popup.close()
      document.body.style.overflow = old
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className="preview-reader"
      aria-label={title + ' reader'}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' && page < pages.length - 1) turn(1)
        if (e.key === 'ArrowLeft' && page) turn(-1)
      }}
    >
      <div className="preview-top">
        <strong>{title}</strong>
        {!google && (
          <button
            className="icon"
            onClick={() => setZoom(!zoom)}
            aria-label={zoom ? 'Fit to screen' : 'Zoom in'}
          >
            {zoom ? <ZoomOut /> : <ZoomIn />}
          </button>
        )}
        <button aria-label="Close reader" className="icon" onClick={close}>
          <X />
        </button>
      </div>
      {pending && !failed && (
        <div className="reader-wait">
          <Ninja key={page} label={coverOnly ? 'Loading cover' : 'Loading preview'} />
        </div>
      )}
      {google ? (
        <iframe
          onLoad={() => setPending(false)}
          onError={() => setPending(false)}
          title={title + ' preview on Google Books'}
          src={'https://books.google.com/books?id=' + google + '&printsec=frontcover&output=embed'}
        />
      ) : (
        <div
          key={page}
          className={'preview-page' + (zoom ? ' zoom' : '')}
          onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            const dx = e.changedTouches[0].clientX - touch.current
            if (!zoom && Math.abs(dx) > 60 && ((dx < 0 && page < pages.length - 1) || (dx > 0 && page > 0)))
              turn(dx > 0 ? -1 : 1)
          }}
        >
          {failed ? (
            <div className="page-error">
              <p>Page unavailable from the publisher.</p>
              <button
                className="btn"
                onClick={() => {
                  setPending(true)
                  setRetry(retry + 1)
                  setFailed(false)
                }}
              >
                <RotateCw size={16} />
                Retry
              </button>
            </div>
          ) : (
            <img
              src={pages[page] + (retry ? '?retry=' + retry : '')}
              referrerPolicy="no-referrer"
              alt={title + (coverOnly ? ' cover' : ' preview page ' + (page + 1))}
              onLoad={() => setPending(false)}
              onError={() => setFailed(true)}
              onClick={() => setZoom(!zoom)}
            />
          )}
        </div>
      )}
      <div className="preview-controls">
        {google ? (
          'Google Books · Preview access varies by region'
        ) : coverOnly ? (
          'Cover artwork'
        ) : (
          <>
            <button className="round" disabled={!page} onClick={() => turn(-1)} aria-label="Previous page">
              <ChevronLeft />
            </button>
            <span aria-live="polite">
              Page {page + 1} / {pages.length}
            </span>
            <button
              className="round"
              disabled={page === pages.length - 1}
              onClick={() => turn(1)}
              aria-label="Next page"
            >
              <ChevronRight />
            </button>
          </>
        )}
      </div>
    </dialog>
  )
}
