import { useEffect, useRef, useState } from 'react'
import { MEMBERS, type MemberId } from '../lib/group'
import { memberName, personalCall } from '../lib/ledger'
import { langInfo } from '../lib/i18n'
import { speak, stopSpeaking } from '../lib/speech'
import { useLedger } from '../lib/store'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#']

export function Phone() {
  const { state, lang, t } = useLedger()
  const [who, setWho] = useState<MemberId>('rekha')
  const [phase, setPhase] = useState<'idle' | 'ringing' | 'talking'>('idle')
  const [line, setLine] = useState(-1)
  const timer = useRef<number | null>(null)
  const member = MEMBERS.find((m) => m.id === who)!
  const lines = personalCall(who, state.entries, lang)

  useEffect(
    () => () => {
      stopSpeaking()
      if (timer.current) window.clearTimeout(timer.current)
    },
    [],
  )

  const call = () => {
    stopSpeaking()
    setPhase('ringing')
    setLine(-1)
    timer.current = window.setTimeout(async () => {
      setPhase('talking')
      await speak(lines, setLine, langInfo(lang).speech)
      setPhase('idle')
    }, 1600)
  }

  const hang = () => {
    if (timer.current) window.clearTimeout(timer.current)
    stopSpeaking()
    setPhase('idle')
    setLine(-1)
  }

  return (
    <section className="wrap section-gap" aria-labelledby="phone-title">
      <h2 id="phone-title" className="sr-only">After the meeting</h2>
      <p className="para" data-reveal>
        After the meeting each woman’s keypad phone
        <span className="slot"><img src="/assets/bamari-and-bedi-shg-treasurer-and-president.jpg" alt="" width="1024" height="978" loading="lazy" /></span>
        rings with her balance. Sums that do not add up
        <span className="slot slot-ui" data-ui>check</span>
        never reach the book, and the register
        <span className="slot"><img src="/assets/hih-shg-meeting-08-08-21-08.jpg" alt="" width="1024" height="768" loading="lazy" style={{ objectPosition: '45% 50%' }} /></span>
        becomes a record a bank can read.
      </p>

      <div className="phone-row">
        <div className={`keypad-phone ${phase === 'ringing' ? 'is-ringing' : ''}`} data-ui aria-live="polite">
          <div className="kp-earpiece" />
          <div className="kp-screen hi">
            <div className="kp-title">
              <span>{phase === 'idle' ? member.phone : 'Baithak'}</span>
              <span>{phase === 'ringing' ? t('calling') : phase === 'talking' ? t('onCall') : '▮▮▮'}</span>
            </div>
            {phase === 'idle' && <p>{t('pressGreen', { name: memberName(member, lang) })}</p>}
            {phase !== 'idle' &&
              lines.map((l, i) => (
                <p key={i} className={line === i || phase === 'ringing' ? '' : 'is-dim'} style={{ display: Math.abs(i - Math.max(line, 0)) <= 2 ? 'block' : 'none' }}>
                  {l}
                </p>
              ))}
          </div>
          <div className="kp-keys" aria-hidden="true">
            {KEYS.map((k) => (
              <span key={k} className="kp-key">{k}</span>
            ))}
          </div>
          <div className="kp-call">
            <button type="button" className="kp-green" onClick={call} disabled={phase !== 'idle'}>{t('call')}</button>
            <button type="button" className="kp-red" onClick={hang}>{t('end')}</button>
          </div>
        </div>

        <div data-reveal>
          <h3 className="h2 script" style={{ fontSize: 'clamp(28px, 2.6vw, 40px)' }}>{t('callTitle')}</h3>
          <p className="script" style={{ marginTop: 12, maxWidth: '44ch' }}>{t('callBody')}</p>
          <div className="oval phone-photo">
            <img src="/assets/hih-shg-meeting-08-08-21-08.jpg" alt="A woman holds her group’s bank passbook during a self-help group meeting" width="1024" height="768" loading="lazy" />
          </div>
          <div className="who" role="group" aria-label="Member to call">
            {MEMBERS.map((m) => (
              <button key={m.id} type="button" aria-pressed={who === m.id} onClick={() => { hang(); setWho(m.id) }}>
                {memberName(m, lang)}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
