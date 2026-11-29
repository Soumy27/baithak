import { SAMPLES } from '../lib/i18n'
import { totals, rupees } from '../lib/ledger'
import { useLedger } from '../lib/store'
import { Feed, Heard, MicButton } from './LiveFeed'
import { Whorl } from './Whorl'

export function Hero() {
  const { say, listening, state, canListen, t, lang } = useLedger()
  const tot = totals(state.entries)
  return (
    <section className="hero wrap" aria-labelledby="hero-title">
      <Whorl rings={22} strokeWidth={0.5} live={listening} className="hero-whorl" />
      <div className="hero-copy">
        <h1 id="hero-title" className="script" data-reveal>{t('heroTitle')}</h1>
        <p className="hero-sub script" data-reveal>{t('heroSub')}</p>
        <div className="hero-actions" data-reveal>
          <a className="btn" href="#meeting">{t('runMeeting')}</a>
          <a className="btn btn-quiet" href="#how">{t('howItWorks')}</a>
        </div>
      </div>

      <div className="hero-stage">
        <Whorl rings={16} strokeWidth={0.6} live={listening} className="hero-whorl-stage" seed={11} />
        <div className="hero-fragment" data-ui>
          <div className="panel" style={{ display: 'grid', gap: 14 }}>
            <div className="panel-row">
              <div>
                <h3>{state.groupName}</h3>
                <p className="panel-sub">{t('meeting')} 87 · {t('inHand')} {rupees(tot.cash)}</p>
              </div>
              <MicButton size={56} />
            </div>
            <Heard />
            <div className="chips" aria-label={t('linesToTry')}>
              {SAMPLES[lang].slice(0, canListen ? 3 : 4).map((line) => (
                <button key={line} type="button" className="chip hi" onClick={() => say(line)}>
                  {line}
                </button>
              ))}
            </div>
            <Feed limit={3} />
          </div>
        </div>
      </div>
    </section>
  )
}
