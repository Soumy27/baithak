import { useEffect, useRef, useState, type FormEvent } from 'react'
import { type MemberId } from '../lib/group'
import { SAMPLES, langInfo } from '../lib/i18n'
import { meetingSummary, memberName, memberViews, rupees, totals } from '../lib/ledger'
import { speak, stopSpeaking, speechSupported, voiceFor } from '../lib/speech'
import { useLedger } from '../lib/store'
import { Feed, Heard } from './LiveFeed'
import { Whorl } from './Whorl'

export function Meeting() {
  const {
    state, dispatch, say, listening, toggleListening, canListen, blockedBy, interim, error, notice,
    lang, t, engine, setEngine, onlineAvailable, offlineAvailable, offlineStatus,
  } = useLedger()
  const [typed, setTyped] = useState('')
  const [reading, setReading] = useState<MemberId | 'intro' | null>(null)
  const [readingText, setReadingText] = useState('')
  const loadingModel = engine === 'offline' && offlineStatus === 'loading'
  const samples = SAMPLES[lang]
  const info = langInfo(lang)
  const hasVoice = !!voiceFor(info.speech) || lang === 'en'
  const views = memberViews(state.entries)
  const tot = totals(state.entries)
  const touched = new Set(state.entries.filter((e) => e.status === 'ok').map((e) => e.memberId))
  const pending = state.entries.filter((e) => e.status !== 'ok').length
  const readingRef = useRef(false)

  useEffect(() => () => stopSpeaking(), [])

  const submit = (ev: FormEvent) => {
    ev.preventDefault()
    if (!typed.trim()) return
    say(typed)
    setTyped('')
  }

  const readAloud = async () => {
    if (readingRef.current) {
      stopSpeaking()
      readingRef.current = false
      setReading(null)
      return
    }
    const s = meetingSummary(state.entries, lang)
    const order: Array<MemberId | 'intro'> = ['intro', ...s.members.map((m) => m.id)]
    const lines = [s.intro, ...s.members.map((m) => m.text)]
    readingRef.current = true
    await speak(
      lines,
      (i) => {
        setReading(i < 0 ? null : order[i])
        setReadingText(i < 0 ? '' : lines[i])
      },
      info.speech,
    )
    if (readingRef.current) dispatch({ type: 'close' })
    readingRef.current = false
    setReading(null)
  }

  const instruction = !canListen
    ? blockedBy
      ? `${blockedBy}: ${t('instrNoMic')}`
      : t('instrNoMic')
    : engine === 'offline'
      ? t('instrOffline')
      : t('instrOnline')

  return (
    <section id="meeting" className={`meeting section-gap ${listening ? 'is-live' : ''}`} aria-labelledby="meeting-title">
      <div className="wrap" style={{ paddingBlock: 'clamp(56px, 8vw, 120px)' }}>
        <div className="meeting-grid">
          <div>
            <div className="meeting-head">
              <h2 id="meeting-title" className="h2 script" data-reveal>
                {listening ? t('titleLive') : t('titleIdle')}
              </h2>
              <p className="script" data-reveal>{instruction}</p>
              {canListen && onlineAvailable && offlineAvailable && (
                <div className="who" role="group" aria-label="Speech engine">
                  <button type="button" aria-pressed={engine === 'online'} onClick={() => setEngine('online')}>{t('engineOnline')}</button>
                  <button type="button" aria-pressed={engine === 'offline'} onClick={() => setEngine('offline')}>{t('engineOffline')}</button>
                </div>
              )}
              {loadingModel && (
                <p className="engine-status" role="status">
                  <span className="spinner" aria-hidden="true" /> {t('loadingModel')}
                </p>
              )}
              {engine === 'offline' && offlineStatus === 'ready' && !listening && !error && (
                <p className="engine-status" role="status">{t('modelReady')}</p>
              )}
              {!hasVoice && speechSupported() && (
                <p className="engine-status" role="status">{t('noVoice', { lang: info.native })}</p>
              )}
              {notice && <p className="engine-status" role="status">{notice}</p>}
              {error && <p className="error" role="alert">{error}</p>}
              <p className="interim hi" aria-live="polite">{interim}</p>
            </div>

            <div className="big-mic-stage">
              <button
                type="button"
                className={`big-mic ${listening ? 'is-live' : ''}`}
                onClick={canListen ? toggleListening : () => say(samples[state.entries.length ? 1 : 0])}
                aria-pressed={canListen ? listening : undefined}
                aria-busy={loadingModel}
                data-ui
              >
                <Whorl rings={12} strokeWidth={1.1} live={listening} />
                <span className="big-mic-label script">
                  {!canListen ? t('tryLine') : loadingModel ? t('loading') : listening ? t('listening') : t('speak')}
                  <small>
                    {!canListen ? t('noMic') : loadingModel ? t('offlineModel') : listening ? t('tapStop') : engine === 'offline' ? t('offlineSub') : t('tapTalk')}
                  </small>
                </span>
              </button>
            </div>
          </div>

          <div className="register" data-ui data-reveal>
            <div className="register-head">
              <div>
                <h3>{state.groupName}</h3>
                <p className="panel-sub">Rampur, Sitapur · {t('meeting')} 87 · 10</p>
              </div>
              <p className="panel-sub num">
                {t('inHand')} <strong style={{ color: 'var(--paper-ink)', fontSize: 18 }}>{rupees(tot.cash)}</strong>
              </p>
            </div>

            <div style={{ marginTop: 16, display: 'grid', gap: 10 }}>
              <Heard />
              <form onSubmit={submit} style={{ display: 'flex', gap: 8 }}>
                <label htmlFor="typed" className="sr-only">{t('typeLine')}</label>
                <input
                  id="typed"
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  placeholder={t('typePlaceholder', { x: samples[0].split(',')[0] })}
                  className="heard hi"
                  style={{ flex: 1, minWidth: 0 }}
                  autoComplete="off"
                />
                <button className="btn btn-paper" type="submit">{t('add')}</button>
              </form>
              <div className="chips" aria-label={t('linesToTry')}>
                {samples.map((line) => (
                  <button key={line} type="button" className="chip hi" onClick={() => say(line)}>{line}</button>
                ))}
              </div>
            </div>

            <div className="table-scroll">
              <table className="ledger-table">
                <caption className="sr-only">{t('totalSavings')}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t('member')}</th>
                    <th scope="col" className="r">{t('savedToday')}</th>
                    <th scope="col" className="r">{t('totalSavings')}</th>
                    <th scope="col" className="r hide-sm">{t('repaid')}</th>
                    <th scope="col" className="r">{t('loanLeft')}</th>
                  </tr>
                </thead>
                <tbody>
                  {views.map((m) => (
                    <tr key={m.id} className={`${reading === m.id ? 'is-reading' : touched.has(m.id) ? 'is-new' : ''}`}>
                      <td>
                        <span className="member-cell">
                          <span className="thumb" aria-hidden="true">{m.name[0]}</span>
                          {lang === 'en' ? m.name : memberName(m, lang)}
                          {lang !== 'en' && <span className="hi">{m.name}</span>}
                        </span>
                      </td>
                      <td className="r">{m.today.saving ? rupees(m.today.saving) : '–'}</td>
                      <td className="r">{rupees(m.savingsNow)}</td>
                      <td className="r hide-sm">{m.today.repayment ? rupees(m.today.repayment + m.today.interest) : '–'}</td>
                      <td className="r">{m.loanNow ? rupees(m.loanNow) : '–'}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td>{t('today')}</td>
                    <td className="r">{rupees(tot.saving)}</td>
                    <td className="r">{rupees(views.reduce((s, m) => s + m.savingsNow, 0))}</td>
                    <td className="r hide-sm">{rupees(tot.repayment + tot.interest)}</td>
                    <td className="r">{rupees(tot.lentOut)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {reading && <p className="reading-now hi" aria-live="polite">{readingText}</p>}

            <div className="register-actions">
              <button type="button" className="btn btn-paper" onClick={readAloud} disabled={!state.entries.length && !reading}>
                {reading ? t('stopReading') : t('readAloud')}
              </button>
              {pending > 0 && <span className="panel-sub">{t('waiting', { n: pending })}</span>}
              <button
                type="button"
                className="btn btn-quiet"
                style={{ marginLeft: 'auto', background: 'var(--paper-2)', color: 'var(--paper-ink)' }}
                onClick={() => {
                  stopSpeaking()
                  dispatch({ type: 'reset' })
                }}
              >
                {t('newMeeting')}
              </button>
            </div>

            <div style={{ marginTop: 20 }}>
              <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 10 }}>{t('todaysBook')}</h3>
              <Feed />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
