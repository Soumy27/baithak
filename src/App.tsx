import { useEffect, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { LedgerProvider } from './lib/store'
import { Hero } from './components/Hero'
import { Meeting } from './components/Meeting'
import { Phone } from './components/Phone'
import { Score } from './components/Score'
import { Band, Cta, Faq, Footer, How, Intro } from './components/Sections'
import { Mark } from './components/Whorl'
import { LanguagePicker } from './components/LanguagePicker'
import { langInfo } from './lib/i18n'
import { useLedger } from './lib/store'

gsap.registerPlugin(ScrollTrigger)

function useMotion() {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document.documentElement.classList.add('js')

    // Entrances: each section's parts rise in order, once. IntersectionObserver works
    // whatever moves the page (wheel, keys, Lenis, a script), so nothing can stay hidden.
    let queued = 0
    const io = new IntersectionObserver(
      (items) => {
        const entering = items.filter((i) => i.isIntersecting).map((i) => i.target as HTMLElement)
        entering.forEach((el, i) => {
          io.unobserve(el)
          window.setTimeout(() => el.classList.add('is-in'), (i + queued) * 80)
        })
        queued = 0
      },
      { rootMargin: '0px 0px -8% 0px' },
    )
    document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el))

    if (reduce) {
      document.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-in'))
      return () => io.disconnect()
    }

    // Smooth scroll, driven by GSAP's ticker so ScrollTrigger stays in step.
    const lenis = new Lenis({ autoRaf: false, lerp: 0.11 })
    lenis.on('scroll', ScrollTrigger.update)
    const tick = (t: number) => lenis.raf(t * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    // In-page links go through Lenis.
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest('a[href^="#"]') as HTMLAnchorElement | null
      if (!a) return
      const id = a.getAttribute('href')!
      const target = id === '#top' ? 0 : document.querySelector(id)
      if (target === null) return
      e.preventDefault()
      lenis.scrollTo(target as HTMLElement | number, { offset: -16, duration: 1.2 })
    }
    document.addEventListener('click', onClick)

    const ctx = gsap.context(() => {
      // The hero thumbprint turns slowly as the page moves, like a dial.
      gsap.to('.hero-whorl', { rotate: 24, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
      gsap.to('.hero-whorl-stage', { rotate: -18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })

      // Signature move: the meeting circle opens like a shutter.
      const mask = document.querySelector<HTMLElement>('[data-shutter]')
      if (mask) {
        gsap.fromTo(mask, { clipPath: 'ellipse(22% 16% at 50% 50%)' }, {
          clipPath: window.innerWidth < 860 ? 'ellipse(70% 44% at 50% 50%)' : 'ellipse(48% 46% at 50% 50%)',
          duration: 1.1, ease: 'power4.inOut',
          scrollTrigger: { trigger: mask, start: 'top 70%', once: true },
        })
        gsap.fromTo(mask.querySelector('img'), { scale: 1.12 }, { scale: 1, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: mask, start: 'top 70%', once: true } })
        // and drifts a little while you read past it
        gsap.fromTo(mask.querySelector('img'), { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: mask, start: 'top bottom', end: 'bottom top', scrub: true } })
      }
    })

    return () => {
      document.removeEventListener('click', onClick)
      gsap.ticker.remove(tick)
      lenis.destroy()
      ctx.revert()
      io.disconnect()
    }
  }, [])
}

function Shell() {
  const { t, lang } = useLedger()
  const [picking, setPicking] = useState(false)
  return (
    <>
      <a href="#meeting" className="sr-only">{t('runMeeting')}</a>
      <header className="nav" id="top">
        <a href="#top" className="wordmark" aria-label="Baithak, home">
          <Mark /> Baithak
        </a>
        <nav className="nav-links script" aria-label="Main">
          <a href="#how">{t('howItWorks')}</a>
          <a href="#score">{t('bankScore')}</a>
          <a href="#faq">{t('questions')}</a>
          <button type="button" className="lang-switch" onClick={() => setPicking(true)} aria-label={`${t('language')}: ${langInfo(lang).native}`}>
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
              <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z" stroke="currentColor" strokeWidth="1.8" />
            </svg>
            {langInfo(lang).native}
          </button>
          <a href="#meeting" className="btn">{t('runMeeting')}</a>
        </nav>
      </header>
      <main>
        <Hero />
        <Intro />
        <How />
        <Meeting />
        <Band />
        <Phone />
        <Score />
        <Faq />
        <Cta />
      </main>
      <Footer />
      <LanguagePicker open={picking} onClose={() => setPicking(false)} />
    </>
  )
}

export default function App() {
  useMotion()
  return (
    <LedgerProvider>
      <Shell />
    </LedgerProvider>
  )
}
