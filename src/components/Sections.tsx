import { useState, type FormEvent } from 'react'
import { useLedger } from '../lib/store'
import { Mark } from './Whorl'

const img = (name: string) => `/assets/${name}`

export function Intro() {
  return (
    <section className="intro wrap" aria-labelledby="intro-title">
      <h2 id="intro-title" className="sr-only">Why Baithak</h2>
      <p className="statement" data-reveal>
        Every week ten women sit in a circle
        <span className="frame"><img src={img('india-faces-rural-women-driving-their-own.jpg')} alt="" width="1920" height="1440" loading="lazy" /></span>
        save into a tin box
        <span className="frame"><img src={img('bamari-and-bedi-shg-treasurer-and-president.jpg')} alt="" width="1024" height="978" loading="lazy" style={{ objectPosition: '70% 85%' }} /></span>
        and thumbprint numbers
        <span className="frame"><img src={img('hih-shg-meeting-08-08-21-08.jpg')} alt="" width="1024" height="768" loading="lazy" /></span>
        many cannot read.
      </p>
    </section>
  )
}

function Card({ step }: { step: 1 | 2 | 3 | 4 }) {
  return (
    <div className="mini" data-ui>
      <div className="mini-name">
Rekha <span className="hi" style={{ fontWeight: 400, color: 'var(--paper-soft)' }}>रेखा</span>
      </div>
      {step === 1 && <p className="mini-quote hi">“Rekha 500 kist, 15 byaaj”</p>}
      {step >= 2 && (
        <>
          <p className="mini-line"><span>Repayment</span><strong>₹500</strong></p>
          <p className="mini-line"><span>Interest</span><strong>₹15</strong></p>
        </>
      )}
      {step >= 3 && (
        <p className="mini-line">
          <span>Loan left</span>
          <span><strong>₹1,000</strong> <span className="mini-ok">checked</span></span>
        </p>
      )}
      {step === 4 && <p className="mini-quote hi">रेखा जी, कुल बचत 2,500 रुपये, बाकी लोन 1,000 रुपये।</p>}
      {step === 4 && <p className="panel-sub">Sent to 94•• ••• 077</p>}
    </div>
  )
}

export function How() {
  const steps = [
    'First, the bookkeeper says it.',
    'Then the row fills itself.',
    'Then the sums are checked.',
    'Then everyone hears it.',
  ]
  return (
    <section id="how" className="section-gap" aria-labelledby="how-title">
      <div className="fields">
        {steps.map((s, i) => (
          <div key={s} className="field">
            {i === 0 && <h2 id="how-title" className="h2" data-reveal>One line, spoken once</h2>}
            <div className="field-card">
              <div data-reveal>
                <Card step={(i + 1) as 1 | 2 | 3 | 4} />
              </div>
            </div>
            <p className="field-clause" data-reveal>{s}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

export function Band() {
  return (
    <section className="band section-gap" aria-labelledby="band-title">
      <h2 id="band-title" className="sr-only">The meeting circle</h2>
      <div className="band-mask" data-shutter>
        <img src={img('women-self-help-group-foundation.jpg')} alt="Women of a self-help group sit in a circle on the floor of an open hall during a meeting" width="1920" height="1440" loading="lazy" />
      </div>
      <p className="band-caption">A self-help group meeting in Puducherry. The circle is already the interface.</p>
    </section>
  )
}

const FAQ = [
  ['Does it need the internet?', 'No. The books live on the phone, and Baithak carries its own Hindi speech engine that runs on the device with no connection. In Chrome or Edge it can also use the browser’s online recogniser, which adds English and Hinglish.'],
  ['Which languages does it understand?', 'Hindi, English and the Hinglish between them, with names in Devanagari or Roman letters and amounts as digits or words, like “पाँच सौ” or “dedh hazaar”. Bhojpuri, Marathi, Bengali and Tamil come next.'],
  ['What if it mishears a number?', 'Every line is read back aloud straight away. Anything unusual waits for a yes before it reaches the book: a repayment larger than the loan, an unknown name, a loan bigger than the cash in hand, a saving far above her usual amount.'],
  ['Does it replace the bookkeeper?', 'No. She still runs the meeting. She stops writing and starts being heard by everyone, which protects her as much as the members.'],
  ['Who sees the data?', 'Only the group, on its own phone. The prototype has no server at all. Calls go only to members’ own numbers.'],
  ['Why would a bank care?', 'Banks and the livelihoods mission grade groups on the five Panchasutra habits before linking them to loans. Baithak records all five from the meeting itself, every week, instead of from a register checked once a year.'],
  ['What does it cost a group?', 'Nothing. The plan is to charge banks and lenders for verified group records, never the women.'],
] as const

export function Faq() {
  return (
    <section id="faq" className="wrap section-gap" aria-labelledby="faq-title">
      <div className="faq-grid">
        <div className="faq-head">
          <h2 id="faq-title" className="h2" data-reveal>Questions</h2>
          <div className="oval faq-photo" data-reveal>
            <img src={img('india-faces-rural-women-driving-their-own.jpg')} alt="Two women of a savings group laugh together while counting money beside a tin cash box" width="1920" height="1440" loading="lazy" style={{ objectPosition: '30% 50%' }} />
          </div>
        </div>
        <div className="faq-list">
          {FAQ.map(([q, a], i) => (
            <details key={q} name="faq" open={i === 0} data-reveal>
              <summary>
                {q}
                <span className="plus" aria-hidden="true" />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

export function Cta() {
  const { dispatch, t } = useLedger()
  const [name, setName] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    dispatch({ type: 'rename', name })
    document.getElementById('meeting')?.scrollIntoView({ behavior: 'smooth' })
  }
  return (
    <section className="wrap section-gap" aria-labelledby="cta-title">
      <h2 id="cta-title" className="sr-only">Start your group’s books</h2>
      <form className="cta-sentence" onSubmit={submit} data-reveal>
        {t('ctaStart')}{' '}
        <label htmlFor="group" className="sr-only">{t('ctaPlaceholder')}</label>
        <input id="group" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('ctaPlaceholder')} autoComplete="off" />{' '}
        <button type="submit">{t('ctaToday')}</button>
      </form>
      <p className="cta-note script">{t('ctaNote')}</p>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="footer" aria-labelledby="footer-title">
      <h2 id="footer-title" className="blocks" aria-label="Baithak">
        {'BAITHAK'.split('').map((l, i) => (
          <span key={i} className="block" style={{ height: `${[100, 78, 92, 64, 100, 84, 70][i]}%` }}>{l}</span>
        ))}
      </h2>
      <div className="footer-cols">
        <nav aria-label="Page">
          <a href="#meeting">The meeting</a>
          <a href="#how">How it works</a>
          <a href="#score">Bank score</a>
          <a href="#faq">Questions</a>
        </nav>
        <nav aria-label="Project">
          <a href="https://github.com/Soumy27/baithak" rel="noreferrer">Code on GitHub</a>
          <a href="#meeting">Try the demo</a>
        </nav>
        <div className="contact">
          <p>Built for India Runs on Voice, a Scaler × Wispr Flow hackathon, 2026.</p>
          <p>Prototype. Sample group, names and figures are illustrative.</p>
        </div>
      </div>
      <p className="credits">
        Pictures: <a href="https://commons.wikimedia.org/w/index.php?curid=23467789">“India - Faces - Rural women driving their own change 1”</a> by McKay Savage, <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>, via Wikimedia Commons; <a href="https://commons.wikimedia.org/w/index.php?curid=62445775">“Women self help group foundation”</a> by Pondicherry17, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>, via Wikimedia Commons; <a href="https://www.flickr.com/photos/31042566@N06/3653878334">“Bamari and Bedi, SHG treasurer and president”</a> by Find Your Feet, <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>, via Flickr; <a href="https://www.flickr.com/photos/56796376@N00/6321480751">“HiH - SHG Meeting - 08-08-21 - 08”</a> by mckaysavage, <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>, via Flickr.
      </p>
      <div className="footer-last">
        <span className="wordmark" style={{ fontSize: 16 }}><Mark /> Baithak</span>
        <a className="btn" href="#top">Back to top</a>
      </div>
    </footer>
  )
}
