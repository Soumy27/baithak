import { useEffect, useRef } from 'react'
import { LANGS, translate, type Lang } from '../lib/i18n'
import { useLedger } from '../lib/store'
import { Whorl } from './Whorl'

/** First screen of the app: pick the language the meeting runs in. Also opened from the nav. */
export function LanguagePicker({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { lang, langChosen, setLang } = useLedger()
  const first = useRef<HTMLButtonElement>(null)
  const show = open || !langChosen

  useEffect(() => {
    if (!show) return
    first.current?.focus()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && langChosen) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [show, langChosen, onClose])

  if (!show) return null

  const pick = (l: Lang) => {
    setLang(l)
    onClose()
  }

  return (
    <div className="lang-screen" role="dialog" aria-modal="true" aria-labelledby="lang-title">
      <Whorl rings={18} strokeWidth={0.5} className="lang-whorl" seed={5} />
      <div className="lang-inner">
        <h2 id="lang-title" className="lang-title">
          {translate(lang, 'choose')}
        </h2>
        <p className="lang-sub">{translate(lang, 'chooseSub')}</p>
        <ul className="lang-also" aria-hidden="true">
          {LANGS.filter((l) => l.code !== lang).map((l) => (
            <li key={l.code} lang={l.code}>{translate(l.code, 'choose')}</li>
          ))}
        </ul>
        <div className="lang-grid" role="group" aria-label="Languages">
          {LANGS.map((l, i) => (
            <button
              key={l.code}
              ref={i === 0 ? first : undefined}
              type="button"
              className="lang-tile"
              lang={l.code}
              aria-pressed={langChosen && l.code === lang}
              onClick={() => pick(l.code)}
            >
              <span className="lang-native">{l.native}</span>
              <span className="lang-english">{l.english}{l.offline ? ' · works offline' : ''}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
