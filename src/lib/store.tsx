import { createContext, useCallback, useContext, useEffect, useReducer, useRef, useState, type ReactNode } from 'react'
import { initialState, readBack, reducer, type Action, type LedgerState } from './ledger'
import { VOICE, langInfo, translate, type Lang } from './i18n'
import { blockedBrowser, listen, recognitionSupported, speak, type Listener } from './speech'
import { listenOffline, loadModel, offlinePossible, type OfflineStatus } from './offlineSpeech'

const KEY = 'baithak.meeting.v1'
const LANG_KEY = 'baithak.lang'

function loadLang(): Lang | null {
  try {
    const v = localStorage.getItem(LANG_KEY)
    return v && ['hi', 'en', 'mr', 'bn', 'ta'].includes(v) ? (v as Lang) : null
  } catch {
    return null
  }
}

function load(): LedgerState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...initialState, ...JSON.parse(raw) }
  } catch {
    /* private mode or blocked storage: start fresh */
  }
  return initialState
}

/** "online" = the browser's own recogniser (Chrome, Edge). "offline" = Vosk on this device. */
export type Engine = 'online' | 'offline'

interface Ctx {
  state: LedgerState
  dispatch: (a: Action) => void
  /** Feeds a tapped or typed line, then reads it back. */
  say: (text: string) => void
  listening: boolean
  interim: string
  error: string | null
  notice: string | null
  canListen: boolean
  onlineAvailable: boolean
  offlineAvailable: boolean
  engine: Engine
  setEngine: (e: Engine) => void
  offlineStatus: OfflineStatus
  /** Name of a browser that cannot use online recognition, to explain why. */
  blockedBy: string | null
  /** The language the whole meeting runs in. */
  lang: Lang
  /** False until the person has picked a language on this device. */
  langChosen: boolean
  setLang: (l: Lang) => void
  t: (key: string, params?: Record<string, string | number>) => string
  toggleListening: () => void
}

const LedgerContext = createContext<Ctx | null>(null)

export function LedgerProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load)
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [lang, setLangState] = useState<Lang>(() => loadLang() ?? 'hi')
  const [langChosen, setLangChosen] = useState(() => loadLang() !== null)
  const langRef = useRef(lang)
  langRef.current = lang
  const speechTag = langInfo(lang).speech
  const [onlineAvailable, setOnlineAvailable] = useState(recognitionSupported)
  const offlineAvailable = offlinePossible() && langInfo(lang).offline
  const [engine, setEngineState] = useState<Engine>(() => (recognitionSupported() || !langInfo(loadLang() ?? 'hi').offline ? 'online' : 'offline'))
  const [offlineStatus, setOfflineStatus] = useState<OfflineStatus>('idle')
  const listener = useRef<{ stop: () => void } | null>(null)
  const stateRef = useRef(state)
  stateRef.current = state

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* ignore */
    }
  }, [state])

  const record = useCallback((text: string, spoken: boolean) => {
    const before = stateRef.current.entries.length
    const next = reducer(stateRef.current, { type: 'hear', text })
    const added = next.entries.slice(before)
    const l = langRef.current
    const tag = langInfo(l).speech
    if (added.length) {
      dispatch({ type: 'hear', text })
      void speak(added.map((e) => readBack(e, l)), undefined, tag)
      return
    }
    if (spoken) {
      // A heard line with nothing usable is usually chatter, a cough, or half a word.
      // Show it, but never answer out loud: a spoken apology would be heard and answered again.
      dispatch({ type: 'hear', text })
      return
    }
    dispatch({ type: 'hear', text })
    void speak([VOICE[l].apology], undefined, tag)
  }, [])

  const say = useCallback((text: string) => record(text, false), [record])

  const stop = useCallback(() => {
    listener.current?.stop()
    listener.current = null
    setListening(false)
    setInterim('')
  }, [])

  const onFinal = useCallback(
    (t: string) => {
      setInterim('')
      record(t, true)
    },
    [record],
  )

  const startOffline = useCallback(async () => {
    setError(null)
    setOfflineStatus((s) => (s === 'ready' ? s : 'loading'))
    try {
      await loadModel()
      setOfflineStatus('ready')
      const l = await listenOffline({ onInterim: setInterim, onFinal })
      listener.current = l
      setListening(true)
    } catch (e) {
      setOfflineStatus('error')
      const msg = e instanceof Error ? e.message : String(e)
      setError(/Permission|NotAllowed/i.test(msg) ? 'Microphone permission was refused. Allow it in the address bar, or tap a sample line.' : msg)
      setListening(false)
    }
  }, [onFinal])

  const startOnline = useCallback(() => {
    setError(null)
    const l: Listener | null = listen({
      lang: speechTag,
      onInterim: setInterim,
      onFinal,
      onEnd: () => {
        listener.current = null
        setListening(false)
      },
      onError: (m, code) => {
        listener.current?.stop()
        listener.current = null
        setListening(false)
        // Chrome's service refused us (Electron, Brave, Arc…): fall back to the device.
        if (code === 'network' && !offlineAvailable) {
          setOnlineAvailable(false)
          setError(translate(langRef.current, 'openInChrome'))
          return
        }
        if (code === 'network' && offlineAvailable) {
          setOnlineAvailable(false)
          setEngineState('offline')
          setNotice(translate(langRef.current, 'switchedOffline'))
          void startOffline()
          return
        }
        setError(m)
      },
    })
    if (l) {
      listener.current = l
      setListening(true)
    }
  }, [speechTag, onFinal, offlineAvailable, startOffline])

  const toggleListening = useCallback(() => {
    if (listener.current || listening) {
      stop()
      return
    }
    if (engine === 'offline') void startOffline()
    else startOnline()
  }, [engine, listening, startOffline, startOnline, stop])

  const setEngine = useCallback(
    (e: Engine) => {
      stop()
      setNotice(null)
      setError(null)
      setEngineState(e)
      // Warm the model as soon as someone picks offline.
      if (e === 'offline') {
        setOfflineStatus((s) => (s === 'ready' ? s : 'loading'))
        loadModel()
          .then(() => setOfflineStatus('ready'))
          .catch((err: Error) => {
            setOfflineStatus('error')
            setError(err.message)
          })
      }
    },
    [stop],
  )

  useEffect(() => () => listener.current?.stop(), [])

  const setLang = useCallback(
    (l: Lang) => {
      stop()
      setNotice(null)
      setError(null)
      setLangState(l)
      setLangChosen(true)
      try {
        localStorage.setItem(LANG_KEY, l)
      } catch {
        /* ignore */
      }
      document.documentElement.lang = l
      // Only Hindi has the on-device engine; other languages use the online one.
      if (!langInfo(l).offline) setEngineState('online')
    },
    [stop],
  )

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const t = useCallback((key: string, params?: Record<string, string | number>) => translate(lang, key, params), [lang])

  return (
    <LedgerContext.Provider
      value={{
        state,
        dispatch,
        say,
        listening,
        interim,
        error,
        notice,
        canListen: onlineAvailable || offlineAvailable,
        onlineAvailable,
        offlineAvailable,
        engine,
        setEngine,
        offlineStatus,
        blockedBy: blockedBrowser(),
        lang,
        langChosen,
        setLang,
        t,
        toggleListening,
      }}
    >
      {children}
    </LedgerContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLedger() {
  const c = useContext(LedgerContext)
  if (!c) throw new Error('useLedger outside LedgerProvider')
  return c
}
