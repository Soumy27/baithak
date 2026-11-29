import { readNumber, toAsciiDigits, isNumberWord } from './numbers'
import { fold, foldKeys } from './normalize'
import { MEMBERS as MEMBERS_FOR_HINT, type Member, type MemberId } from './group'

export type EntryType = 'saving' | 'repayment' | 'interest' | 'loan'

export interface ParsedEntry {
  memberId: MemberId | null
  /** The word heard where a name should be, when no member matched. */
  heardName?: string
  type: EntryType
  amount: number
  /** True when no amount was spoken and the member's usual saving was used. */
  assumed?: boolean
}

const KEYWORDS: Record<string, EntryType> = foldKeys({
  // savings
  'बचत': 'saving', 'बच्चत': 'saving', 'बचाए': 'saving', 'बचाये': 'saving', 'जमा': 'saving', 'सेविंग': 'saving', 'सेविंग्स': 'saving',
  bachat: 'saving', bachhat: 'saving', bachaat: 'saving', jama: 'saving', saving: 'saving', savings: 'saving', deposit: 'saving',
  // repayment
  'किस्त': 'repayment', 'किस्ते': 'repayment', 'किस्तें': 'repayment', 'क़िस्ते': 'repayment', 'इंस्टॉलमेंट': 'repayment', 'चुकाया': 'repayment', 'चुकाए': 'repayment', 'किश्त': 'repayment', 'क़िस्त': 'repayment', 'वापस': 'repayment', 'लौटाया': 'repayment', 'लौटाए': 'repayment',
  kist: 'repayment', kisht: 'repayment', qist: 'repayment', kisth: 'repayment', installment: 'repayment', instalment: 'repayment',
  repay: 'repayment', repayment: 'repayment', repaid: 'repayment', wapas: 'repayment', vapas: 'repayment',
  // interest
  'ब्याज': 'interest', 'बियाज': 'interest', 'ब्याजा': 'interest', 'इंटरेस्ट': 'interest', 'सूद': 'interest', 'व्याज': 'interest',
  byaaj: 'interest', byaj: 'interest', biyaj: 'interest', biaj: 'interest', vyaj: 'interest', interest: 'interest', sood: 'interest',
  // loan
  'लोन': 'loan', 'लोन्': 'loan', 'कर्जा': 'loan', 'कर्ज': 'loan', 'कर्ज़': 'loan', 'क़र्ज़': 'loan', 'ऋण': 'loan', 'उधार': 'loan',
  // Marathi
  'हप्ता': 'repayment', 'हप्ते': 'repayment', 'परतफेड': 'repayment', 'फेडले': 'repayment',
  // Bengali
  'সঞ্চয়': 'saving', 'জমা': 'saving', 'কিস্তি': 'repayment', 'কিস্তির': 'repayment', 'শোধ': 'repayment',
  'সুদ': 'interest', 'ঋণ': 'loan', 'লোন': 'loan', 'ধার': 'loan',
  // Tamil
  'சேமிப்பு': 'saving', 'சேமிப்பாக': 'saving', 'தவணை': 'repayment', 'வட்டி': 'interest', 'கடன்': 'loan', 'லோன்': 'loan',
  // English
  loan: 'loan', lone: 'loan', karz: 'loan', karza: 'loan', karj: 'loan', rin: 'loan', udhaar: 'loan', udhar: 'loan',
})

/** Words that never stand for a name, so an unknown word next to an amount is not taken for one. */
const FILLER = new Set(
  [
  'ko', 'ne', 'ka', 'ki', 'ke', 'ji', 'aur', 'bhi', 'rupaye', 'rupay', 'rupees', 'rs', 'sabki', 'sab', 'ka', 'diya', 'di', 'liya', 'li', 'hai', 'the', 'and',
  'को', 'ने', 'का', 'की', 'के', 'जी', 'और', 'भी', 'रुपये', 'रुपए', 'रूपये', 'सबकी', 'सब', 'दिया', 'दी', 'लिया', 'ली', 'है',
  'सगळ्यांची', 'सगळ्यांचे', 'ताई', 'आणि', 'रुपयांचे', 'दिले',
  'কে', 'এর', 'টাকা', 'সবার', 'আর', 'ও', 'দিদি', 'দিল', 'দিলেন',
  'ரூபாய்', 'எல்லோரும்', 'அக்கா', 'மற்றும்', 'கொடுத்தார்',
].map(fold),
)

export function tokenize(text: string): string[] {
  return toAsciiDigits(text)
    .toLowerCase()
    .replace(/(\d),(\d)/g, '$1$2')
    .replace(/₹/g, ' ')
    .replace(/(\d)([a-zऀ-ॿ])/g, '$1 $2')
    .split(/[\s.,!?;:।|"'()]+/)
    .filter(Boolean)
    .map(fold)
}

function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) dp[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      )
    }
  }
  return dp[a.length][b.length]
}

export function matchMember(token: string, members: Member[]): MemberId | null {
  for (const m of members) if (m.aliases.some((a) => fold(a) === token)) return m.id
  // Names with a case ending: मीनाला, মীনাকে, மீனாவுக்கு ("to Meena").
  for (const m of members) {
    if (m.aliases.some((a) => /[^a-z]/.test(a) && fold(a).length >= 3 && token.startsWith(fold(a)) && token.length - fold(a).length <= 6)) return m.id
  }
  if (token.length < 4) return null
  let best: { id: MemberId; d: number } | null = null
  for (const m of members) {
    for (const alias of m.aliases) {
      const d = editDistance(token, fold(alias))
      if (d <= 1 && (!best || d < best.d)) best = { id: m.id, d }
    }
  }
  return best?.id ?? null
}

const KEYWORD_STEMS = Object.keys(KEYWORDS).filter((k) => /[^a-z]/.test(k) && k.length >= 3)

function keywordOf(t: string): EntryType | null {
  if (t in KEYWORDS) return KEYWORDS[t]
  // Indic words take endings: வட்டியாக, কিস্তিতে, कर्जाचे.
  const stem = KEYWORD_STEMS.find((k) => t.startsWith(k) && t.length - k.length <= 5)
  return stem ? KEYWORDS[stem] : null
}

type Item =
  | { kind: 'name'; id: MemberId }
  | { kind: 'unknown'; word: string }
  | { kind: 'num'; value: number }
  | { kind: 'kw'; type: EntryType }

function classify(tokens: string[], members: Member[]): Item[] {
  const items: Item[] = []
  let i = 0
  while (i < tokens.length) {
    const t = tokens[i]
    const kw = keywordOf(t)
    if (kw) {
      items.push({ kind: 'kw', type: kw })
      i++
      continue
    }
    const id = matchMember(t, members)
    if (id) {
      items.push({ kind: 'name', id })
      i++
      continue
    }
    if (isNumberWord(t)) {
      const n = readNumber(tokens, i)
      if (n) {
        items.push({ kind: 'num', value: n.value })
        i += n.used
        continue
      }
    }
    if (!FILLER.has(t) && /^[a-zऀ-ॿ]{3,}$/.test(t)) items.push({ kind: 'unknown', word: t })
    i++
  }
  return items
}

/**
 * Parses one spoken line into ledger entries.
 * "Rekha 500 kist, 15 byaaj" -> repayment 500 + interest 15 for Rekha.
 * "Geeta Savitri sabki 100 bachat" -> one saving of 100 for each name.
 */
export function parseUtterance(text: string, members: Member[]): ParsedEntry[] {
  const items = classify(tokenize(text), members)
  const out: ParsedEntry[] = []

  let who: Array<{ id: MemberId | null; heard?: string }> = []
  let collectingNames = false
  let pendingNum: number | null = null
  let pendingKw: EntryType | null = null
  let lastUnknown: string | undefined

  const emit = (type: EntryType, amount: number | null) => {
    const targets = who.length ? who : [{ id: null, heard: lastUnknown }]
    for (const w of targets) {
      if (amount === null) {
        if (type !== 'saving' || !w.id) continue
        const m = members.find((x) => x.id === w.id)!
        out.push({ memberId: w.id, type, amount: m.usualSaving, assumed: true })
      } else {
        out.push({ memberId: w.id, heardName: w.id ? undefined : w.heard, type, amount })
      }
    }
  }

  const flushPending = () => {
    if (pendingKw && pendingNum === null) emit(pendingKw, null)
    pendingKw = null
    pendingNum = null
  }

  for (const item of items) {
    if (item.kind === 'name' || item.kind === 'unknown') {
      // A run of names ("Geeta Savitri Anita") shares the amounts that follow.
      if (!collectingNames) {
        flushPending()
        who = []
      }
      collectingNames = true
      if (item.kind === 'name') who.push({ id: item.id })
      else {
        // An unknown word only counts as a name when nothing known is around it.
        lastUnknown = item.word
        if (!who.some((w) => w.id)) who.push({ id: null, heard: item.word })
      }
      continue
    }
    collectingNames = false
    // Drop unknown words that sat beside a real name.
    if (who.some((w) => w.id)) who = who.filter((w) => w.id)

    if (item.kind === 'num') {
      if (pendingKw) {
        emit(pendingKw, item.value)
        pendingKw = null
      } else if (pendingNum !== null) {
        pendingNum = item.value // two numbers in a row: keep the latest
      } else pendingNum = item.value
    } else if (item.kind === 'kw') {
      if (pendingNum !== null) {
        emit(item.type, pendingNum)
        pendingNum = null
      } else {
        if (pendingKw) emit(pendingKw, null)
        pendingKw = item.type
      }
    }
  }
  flushPending()
  return out
}

/**
 * True when a line has at least two of: a member name, an amount, a ledger word.
 * Used to tell a half-heard entry (worth showing) from chatter (worth ignoring).
 */
export function looksLikeAnEntry(text: string, members: Member[] = MEMBERS_FOR_HINT): boolean {
  const items = classify(tokenize(text), members)
  const kinds = new Set(items.filter((i) => i.kind !== 'unknown').map((i) => i.kind))
  return kinds.size >= 2
}
