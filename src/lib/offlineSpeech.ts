// Offline Hindi speech recognition: Vosk (Kaldi) compiled to WebAssembly, running in a worker.
// No keys and no network once the model is cached. Loaded on demand so the page stays light.
import type { Model } from 'vosk-browser'
import { MEMBERS } from './group'
import { isOwnEcho, isSelfSpeaking, makeDeduper } from './speech'

export const MODEL_URL = `${import.meta.env.BASE_URL}models/vosk-model-small-hi-0.22.tar.gz`

// The words a meeting is made of. Constraining the recogniser to them is what makes
// a 42 MB model accurate enough for names and amounts.
const VOCAB = [
  ...new Set([
    ...MEMBERS.flatMap((m) => m.aliases.filter((a) => /[ऀ-ॿ]/.test(a))),
    // ledger words
    'बचत', 'जमा', 'किस्त', 'किश्त', 'ब्याज', 'सूद', 'लोन', 'कर्ज', 'उधार', 'वापस',
    // numbers
    'एक', 'दो', 'तीन', 'चार', 'पांच', 'पाँच', 'छह', 'सात', 'आठ', 'नौ', 'दस', 'ग्यारह', 'बारह', 'पंद्रह',
    'बीस', 'पच्चीस', 'तीस', 'पैंतीस', 'चालीस', 'पैंतालीस', 'पचास', 'साठ', 'सत्तर', 'पचहत्तर', 'अस्सी', 'नब्बे',
    'सौ', 'हजार', 'हज़ार', 'लाख', 'डेढ़', 'ढाई', 'साढ़े', 'सवा',
    // glue
    'को', 'ने', 'की', 'का', 'जी', 'और', 'सबकी', 'सब', 'रुपये', 'रुपए', 'दिया', 'दी', 'दिए', 'लिया', 'ली',
  ]),
]

export const GRAMMAR = JSON.stringify([VOCAB.join(' '), '[unk]'])

let modelPromise: Promise<Model> | null = null

export type OfflineStatus = 'idle' | 'loading' | 'ready' | 'error'

export function offlinePossible(): boolean {
  return typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof WebAssembly !== 'undefined'
}

/** Loads (once) and caches the model. Rejects with a readable message. */
export function loadModel(): Promise<Model> {
  if (!modelPromise) {
    modelPromise = (async () => {
      const head = await fetch(MODEL_URL, { method: 'HEAD' }).catch(() => null)
      if (!head || !head.ok || /text\/html/.test(head.headers.get('content-type') ?? '')) {
        throw new Error('The offline Hindi model is not on this server yet. Run “npm run model” once, then reload.')
      }
      const { createModel } = await import('vosk-browser')
      return createModel(MODEL_URL, -1)
    })().catch((e: unknown) => {
      modelPromise = null
      throw e instanceof Error ? e : new Error('The offline model could not be loaded.')
    })
  }
  return modelPromise
}

export interface OfflineListener {
  stop: () => void
}

export async function listenOffline(opts: {
  onInterim: (text: string) => void
  onFinal: (text: string) => void
}): Promise<OfflineListener> {
  const model = await loadModel()
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 },
  })
  const ctx = new AudioContext()
  const recognizer = new model.KaldiRecognizer(ctx.sampleRate, GRAMMAR)
  const fresh = makeDeduper()
  let wasSpeaking = false
  recognizer.on('result', (msg) => {
    if (msg.event !== 'result') return
    const text = msg.result.text.replace(/\[unk\]/g, '').replace(/\s+/g, ' ').trim()
    opts.onInterim('')
    if (text && fresh(text) && !isOwnEcho(text)) opts.onFinal(text)
  })
  recognizer.on('partialresult', (msg) => {
    if (msg.event !== 'partialresult') return
    opts.onInterim(msg.result.partial.replace(/\[unk\]/g, '').trim())
  })

  const source = ctx.createMediaStreamSource(stream)
  // ScriptProcessor is old but runs everywhere without a separate worklet file.
  const node = ctx.createScriptProcessor(4096, 1, 1)
  node.onaudioprocess = (ev) => {
    // While Baithak reads back, feed silence so it never transcribes its own voice,
    // and the silence also closes any phrase that was in progress.
    const self = isSelfSpeaking()
    try {
      if (self) {
        if (!wasSpeaking) recognizer.retrieveFinalResult()
        recognizer.acceptWaveformFloat(new Float32Array(ev.inputBuffer.length), ctx.sampleRate)
      } else recognizer.acceptWaveform(ev.inputBuffer)
    } catch {
      /* a dropped chunk is not worth stopping for */
    }
    wasSpeaking = self
  }
  source.connect(node)
  node.connect(ctx.destination)

  return {
    stop: () => {
      try {
        recognizer.retrieveFinalResult()
      } catch {
        /* ignore */
      }
      node.disconnect()
      source.disconnect()
      stream.getTracks().forEach((t) => t.stop())
      window.setTimeout(() => {
        recognizer.remove()
        void ctx.close()
      }, 400)
    },
  }
}
