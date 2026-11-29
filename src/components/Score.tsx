import { memberViews, panchasutra, rupees, totals } from '../lib/ledger'
import { useLedger } from '../lib/store'
import { Whorl } from './Whorl'

export function Score() {
  const { state, t } = useLedger()
  const sutras = panchasutra(state)
  const met = sutras.filter((s) => s.met).length
  const tot = totals(state.entries)
  const saved = memberViews(state.entries).filter((m) => m.today.saving > 0).length

  return (
    <section id="score" className="wrap section-gap" aria-labelledby="score-title">
      <div className="tiles">
        <h2 id="score-title" className="tiles-heading script" data-reveal>{t('scoreTitle')}</h2>
        <div className="tile tile-a" data-reveal>
          <p className="tile-fig script" aria-live="polite">{t('scoreFig', { n: met })}</p>
          <p className="script" style={{ marginTop: 12, fontSize: 17, maxWidth: '36ch' }}>{t('scoreBody')}</p>
          <ul className="sutras">
            {sutras.map((s) => (
              <li key={s.key} className={`sutra ${s.met ? '' : 'is-off'}`}>
                <Whorl rings={s.met ? 5 : 2} strokeWidth={6} seed={s.key.length} />
                <span className="script">
                  {t(`s_${s.key}`)}
                  <span style={{ display: 'block', fontSize: 14, opacity: 0.8 }}>
                    {s.key === 'books' ? t(s.met ? 's_books_done' : 's_books_open') : t(`s_${s.key}_d`)}
                  </span>
                </span>
                <span className="val">{s.key === 'books' ? t(s.met ? 'readOut' : 'open') : s.value}</span>
              </li>
            ))}
          </ul>
          <p className="tile-cap" style={{ marginTop: 28 }}>
            {met === 5 ? t('scoreAll') : t('scoreRun')}
          </p>
        </div>
        <div className="tile tile-b" data-reveal>
          <p className="tile-fig" style={{ fontSize: 'clamp(40px, 3.6vw, 64px)' }}>{rupees(tot.cash)}</p>
          <p className="tile-cap script">{t('scoreCash', { fund: rupees(tot.fund) })}</p>
        </div>
        <div className="tile tile-c" data-reveal>
          <p className="tile-fig" style={{ fontSize: 'clamp(40px, 3.6vw, 64px)' }}>{saved}/10</p>
          <p className="tile-cap script">{t('scoreSaved')}</p>
        </div>
      </div>
    </section>
  )
}
