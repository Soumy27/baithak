import { MEMBERS, type MemberId } from '../lib/group'
import { memberName, rupees, type Entry } from '../lib/ledger'
import { TYPE_WORDS } from '../lib/i18n'
import { useLedger } from '../lib/store'
import { looksLikeAnEntry } from '../lib/parser'
import { SAMPLES } from '../lib/i18n'
import { Whorl } from './Whorl'

export function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

export function MicButton({ size = 64 }: { size?: number }) {
  const { listening, toggleListening, canListen, t } = useLedger()
  if (!canListen) return null
  return (
    <button
      type="button"
      className={`mic ${listening ? 'is-live' : ''}`}
      style={{ ['--size' as string]: `${size}px` }}
      onClick={toggleListening}
      aria-pressed={listening}
      aria-label={listening ? t('tapStop') : t('speak')}
    >
      <Whorl rings={5} strokeWidth={2.2} live={listening} />
      <MicIcon />
    </button>
  )
}

const nameOf = (id: MemberId | null) => MEMBERS.find((m) => m.id === id)

function EntryRow({ e }: { e: Entry }) {
  const { dispatch, lang, t } = useLedger()
  const m = nameOf(e.memberId)
  const who = (id: unknown) => {
    const x = nameOf(id as MemberId)
    return x ? memberName(x, lang) : ''
  }
  const note = e.noteKey
    ? t(e.noteKey, {
        ...Object.fromEntries(Object.entries(e.noteParams ?? {}).map(([k, v]) => [k, typeof v === 'number' ? rupees(v) : v])),
        name: who(e.noteParams?.member),
      })
    : e.note
  return (
    <li className={`entry is-${e.status}`}>
      <span className="dot" aria-hidden="true" />
      <span>
        <strong>{m ? memberName(m, lang) : t('unknownName')}</strong> · {TYPE_WORDS[lang][e.type]}
        {e.assumed ? ` (${t('usualAmount')})` : ''}
        <span className="sr-only">{e.status === 'ok' ? ', added to the book' : ', waiting for a check'}</span>
      </span>
      <span className="entry-amount">{rupees(e.amount)}</span>
      {note && <span className="entry-note">{note}</span>}
      {e.status === 'check' && (
        <span className="entry-actions">
          <button type="button" onClick={() => dispatch({ type: 'confirm', id: e.id })}>{t('yesAdd')}</button>
          <button type="button" className="ghost" onClick={() => dispatch({ type: 'remove', id: e.id })}>{t('remove')}</button>
        </span>
      )}
      {e.status === 'needs-name' && (
        <span className="entry-actions">
          {MEMBERS.map((x) => (
            <button key={x.id} type="button" className="ghost" onClick={() => dispatch({ type: 'assign', id: e.id, memberId: x.id })}>
              {memberName(x, lang)}
            </button>
          ))}
          <button type="button" onClick={() => dispatch({ type: 'remove', id: e.id })}>{t('remove')}</button>
        </span>
      )}
    </li>
  )
}

export function Feed({ limit }: { limit?: number }) {
  const { state, t } = useLedger()
  const list = [...state.entries].reverse()
  const shown = limit ? list.slice(0, limit) : list
  if (!shown.length) {
    return <p className="empty-feed">{t('empty')}</p>
  }
  return (
    <ul className="feed" aria-live="polite">
      {shown.map((e) => (
        <EntryRow key={e.id} e={e} />
      ))}
    </ul>
  )
}

export function Heard() {
  const { interim, state, listening, t, lang } = useLedger()
  const text = interim || state.lastHeard
  return (
    <p className={`heard ${text ? '' : 'is-empty'}`} aria-live="polite">
      {text ? <span className="hi">“{text}”</span> : listening ? t('listeningHint') : t('sayExample', { x: SAMPLES[lang][0].split(',')[0] })}
      {state.missed && !interim && state.missed === state.lastHeard && (
        <span className="heard-miss">
          {looksLikeAnEntry(state.missed) ? t('almost', { w: t('keywordsHint') }) : t('notEntry', { w: t('keywordsHint') })}
        </span>
      )}
    </p>
  )
}
