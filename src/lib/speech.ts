// Thin wrappers over the browser's own speech engines. No keys, no server.
// Recognition: Chrome and Edge (webkitSpeechRecognition). Speech: every modern browser.
import { tokenize } from './parser'
import { isNumberWord } from './numbers'

/* eslint-disable @typescript-eslint/no-explicit-any */
type Recognition = any

export type ListenLang = string

/**
 * Browsers that expose the API but are not allowed to use Google's speech service.
 * They fail with a "network" error on every attempt, so we treat them as unsupported.
 */
export function blockedBrowser(): string | null {
  if (typeof navigator === 'undefined') return null
  const ua = navigator.userAgent
  if (/Electron/i.test(ua)) return 'This app preview'
  if ((navigator as any).brave) return 'Brave'
  if (/OPR\//.test(ua)) return 'Opera'
  if (/Vivaldi/i.test(ua)) return 'Vivaldi'
  return null
}

export function recognitionSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) &&
    !blockedBrowser() &&
    !networkBlocked
  )
}

/** Set after a "network" failure so the page switches to tap-and-type for the rest of the visit. */
let networkBlocked = false
export function markNetworkBlocked() {
  networkBlocked = true
}

export const OPEN_IN_CHROME =
  'Speaking needs Google Chrome or Microsoft Edge: other browsers are not allowed to use their speech service. Copy this page’s address into Chrome or Edge to speak. Here you can still tap or type a line.'

/* ---------- Echo guard: never transcribe our own read-back ---------- */
let speakingUntil = 0
// Chrome's recogniser can deliver a transcript a second or two after the sound ended.
const ECHO_TAIL_MS = 1500
const ECHO_MEMORY_MS = 10_000

/** What Baithak said recently, folded into words, to recognise its own voice coming back. */
const recentlySaid: Array<{ words: Set<string>; until: number }> = []

function contentWords(text: string): string[] {
  // Numbers are compared loosely (the recogniser may turn "100" into "सौ"), so drop them.
  return tokenize(text).filter((w) => !/^\d+$/.test(w) && !isNumberWord(w))
}

/**
 * True when a heard line is mostly words Baithak itself spoke in the last few seconds:
 * its read-back, a summary line, or an apology. Catches echoes that arrive late.
 */
export function isOwnEcho(heard: string): boolean {
  const now = Date.now()
  while (recentlySaid.length && recentlySaid[0].until < now) recentlySaid.shift()
  const words = contentWords(heard)
  if (!words.length) return false
  return recentlySaid.some((r) => words.filter((w) => r.words.has(w)).length / words.length >= 0.6)
}

function remember(line: string) {
  recentlySaid.push({ words: new Set(contentWords(line)), until: Date.now() + ECHO_MEMORY_MS })
}

/** True while Baithak is speaking, and for a moment after, so the mic ignores its own voice. */
export function isSelfSpeaking(): boolean {
  return (typeof window !== 'undefined' && window.speechSynthesis?.speaking) || Date.now() < speakingUntil
}

/** Drops a final result identical to one heard a moment ago (restarts can repeat the last phrase). */
export function makeDeduper(windowMs = 4000) {
  let last = ''
  let at = 0
  return (text: string) => {
    const key = text.trim().replace(/\s+/g, ' ')
    const now = Date.now()
    if (key === last && now - at < windowMs) return false
    last = key
    at = now
    return true
  }
}

export interface Listener {
  stop: () => void
}

export function listen(opts: {
  lang: ListenLang
  onInterim: (text: string) => void
  onFinal: (text: string) => void
  onEnd: () => void
  onError: (message: string, code: string) => void
}): Listener | null {
  const Ctor = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition
  if (!Ctor) return null
  const rec: Recognition = new Ctor()
  rec.lang = opts.lang
  rec.continuous = true
  rec.interimResults = true
  rec.maxAlternatives = 1
  let stopped = false
  const fresh = makeDeduper()

  rec.onresult = (ev: any) => {
    // Anything heard while Baithak is reading back is its own voice.
    if (isSelfSpeaking()) {
      opts.onInterim('')
      return
    }
    let interim = ''
    for (let i = ev.resultIndex; i < ev.results.length; i++) {
      const r = ev.results[i]
      const text = String(r[0].transcript ?? '').trim()
      if (r.isFinal) {
        if (text && fresh(text) && !isOwnEcho(text)) opts.onFinal(text)
      } else interim += text + ' '
    }
    opts.onInterim(interim.trim())
  }
  rec.onerror = (ev: any) => {
    const map: Record<string, string> = {
      'not-allowed': 'Microphone permission was refused. Allow it in the address bar, or tap a sample line.',
      'no-speech': 'Nothing was heard. Try again, a little closer to the phone.',
      network: navigator.onLine
        ? OPEN_IN_CHROME
        : 'You are offline, and speech recognition needs a connection. Tap or type a line instead; the books still work offline.',
      'audio-capture': 'No microphone was found.',
    }
    if (ev.error === 'no-speech' || ev.error === 'aborted') return // onend restarts it
    if (ev.error === 'network' && navigator.onLine) markNetworkBlocked()
    stopped = true
    if (ev.error !== 'aborted') opts.onError(map[ev.error] ?? `Speech recognition stopped (${ev.error}).`, ev.error)
  }
  rec.onend = () => {
    // Chrome ends a session after a pause; keep listening until asked to stop.
    if (!stopped) {
      try {
        rec.start()
        return
      } catch {
        // Chrome can refuse an immediate restart; try once more shortly after.
        window.setTimeout(() => {
          if (stopped) return
          try {
            rec.start()
          } catch {
            opts.onEnd()
          }
        }, 250)
        return
      }
    }
    opts.onEnd()
  }
  try {
    rec.start()
  } catch {
    opts.onError('Could not start the microphone.', 'start')
    return null
  }
  return {
    stop: () => {
      stopped = true
      rec.stop()
    },
  }
}

const voiceCache = new Map<string, SpeechSynthesisVoice | null>()

/** The best installed voice for a language ("hi-IN", "ta-IN"…), or null if the device has none. */
export function voiceFor(lang: string): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !window.speechSynthesis) return null
  if (voiceCache.has(lang)) return voiceCache.get(lang)!
  const voices = window.speechSynthesis.getVoices()
  if (!voices.length) return null // not loaded yet; ask again later
  const base = lang.split('-')[0]
  const v =
    voices.find((x) => x.lang === lang && /google/i.test(x.name)) ??
    voices.find((x) => x.lang === lang) ??
    voices.find((x) => x.lang.replace('_', '-').startsWith(base + '-')) ??
    voices.find((x) => x.lang === base) ??
    null
  voiceCache.set(lang, v)
  return v
}

export function speechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

/** Speaks lines one after another. Resolves when done or cancelled. */
export function speak(lines: string[], onLine?: (index: number) => void, lang = 'hi-IN'): Promise<void> {
  if (!speechSupported()) return Promise.resolve()
  const voice = voiceFor(lang)
  // No voice for this language on the device: show each line for as long as it would take to say it.
  if (!voice && !lang.startsWith('en')) return showLines(lines, onLine)
  const synth = window.speechSynthesis
  synth.cancel()
  return new Promise((resolve) => {
    let i = 0
    const next = () => {
      if (i >= lines.length) {
        onLine?.(-1)
        resolve()
        return
      }
      remember(lines[i])
      const u = new SpeechSynthesisUtterance(lines[i])
      if (voice) u.voice = voice
      u.lang = lang
      u.rate = 0.95
      onLine?.(i)
      u.onend = () => {
        speakingUntil = Date.now() + ECHO_TAIL_MS
        i++
        next()
      }
      u.onerror = () => {
        speakingUntil = Date.now() + ECHO_TAIL_MS
        onLine?.(-1)
        resolve()
      }
      speakingUntil = Date.now() + 60_000 // until onend says otherwise
      synth.speak(u)
    }
    next()
  })
}

export function stopSpeaking() {
  speakingUntil = Date.now() + ECHO_TAIL_MS
  if (speechSupported()) window.speechSynthesis.cancel()
}

function showLines(lines: string[], onLine?: (index: number) => void): Promise<void> {
  return new Promise((resolve) => {
    let i = 0
    const next = () => {
      if (i >= lines.length) {
        onLine?.(-1)
        resolve()
        return
      }
      onLine?.(i)
      window.setTimeout(next, Math.min(5000, 1200 + lines[i].length * 45))
      i++
    }
    next()
  })
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => voiceCache.clear()
}
