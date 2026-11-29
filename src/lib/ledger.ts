import { GROUP, MEMBERS, type Member, type MemberId } from './group'
import { parseUtterance, type EntryType, type ParsedEntry } from './parser'
import { VOICE, TYPE_WORDS, type Lang } from './i18n'

export type EntryStatus = 'ok' | 'check' | 'needs-name'

export interface Entry {
  id: string
  memberId: MemberId | null
  heardName?: string
  type: EntryType
  amount: number
  assumed?: boolean
  status: EntryStatus
  /** English note (kept for older saved meetings); the UI shows noteKey translated. */
  note?: string
  noteKey?: string
  noteParams?: Record<string, number | string>
  heard: string
}

export interface LedgerState {
  groupName: string
  entries: Entry[]
  closed: boolean
  lastHeard: string
  /** Lines that produced nothing, so the UI can say so. */
  missed: string | null
}

export const initialState: LedgerState = {
  groupName: GROUP.name,
  entries: [],
  closed: false,
  lastHeard: '',
  missed: null,
}

export type Action =
  | { type: 'hear'; text: string }
  | { type: 'confirm'; id: string }
  | { type: 'remove'; id: string }
  | { type: 'assign'; id: string; memberId: MemberId }
  | { type: 'close' }
  | { type: 'reset' }
  | { type: 'rename'; name: string }

export const TYPE_LABEL: Record<EntryType, { en: string; hi: string }> = {
  saving: { en: 'Saving', hi: 'बचत' },
  repayment: { en: 'Repayment', hi: 'किस्त' },
  interest: { en: 'Interest', hi: 'ब्याज' },
  loan: { en: 'New loan', hi: 'नया लोन' },
}

export const rupees = (n: number) => '₹' + n.toLocaleString('en-IN')

export interface MemberView extends Member {
  today: Record<EntryType, number>
  savingsNow: number
  loanNow: number
}

/** Balances after every confirmed entry of today's meeting. */
export function memberViews(entries: Entry[]): MemberView[] {
  return MEMBERS.map((m) => {
    const today: Record<EntryType, number> = { saving: 0, repayment: 0, interest: 0, loan: 0 }
    for (const e of entries) if (e.status === 'ok' && e.memberId === m.id) today[e.type] += e.amount
    return {
      ...m,
      today,
      savingsNow: m.savings + today.saving,
      loanNow: m.loan - today.repayment + today.loan,
    }
  })
}

export interface Totals {
  saving: number
  repayment: number
  interest: number
  loan: number
  fund: number
  lentOut: number
  cash: number
}

export function totals(entries: Entry[]): Totals {
  const t = { saving: 0, repayment: 0, interest: 0, loan: 0 }
  for (const e of entries) if (e.status === 'ok') t[e.type] += e.amount
  const savings = MEMBERS.reduce((s, m) => s + m.savings, 0) + t.saving
  const fund = savings + GROUP.interestEarned + t.interest
  const lentOut = MEMBERS.reduce((s, m) => s + m.loan, 0) - t.repayment + t.loan
  return { ...t, fund, lentOut, cash: fund - lentOut }
}

/** Decides whether a heard entry can go straight into the book or needs a second look. */
export function check(
  p: ParsedEntry,
  entries: Entry[],
): { status: EntryStatus; note?: string; noteKey?: string; noteParams?: Record<string, number | string> } {
  if (!p.memberId) {
    return {
      status: 'needs-name',
      note: p.heardName ? `Heard “${p.heardName}”, which is not a member. Who was it?` : 'No name was heard. Who was it?',
      noteKey: p.heardName ? 'needNameHeard' : 'needName',
      noteParams: { w: p.heardName ?? '' },
    }
  }
  const view = memberViews(entries).find((m) => m.id === p.memberId)!
  const cash = totals(entries).cash

  switch (p.type) {
    case 'saving':
      if (p.amount > view.usualSaving * 3) {
        return { status: 'check', note: `${view.name} usually saves ${rupees(view.usualSaving)}. Is ${rupees(p.amount)} right?`, noteKey: 'usualSaving', noteParams: { member: view.id, usual: view.usualSaving, amount: p.amount } }
      }
      if (view.today.saving > 0) {
        return { status: 'check', note: `${view.name} already saved ${rupees(view.today.saving)} today. Add another ${rupees(p.amount)}?`, noteKey: 'alreadySaved', noteParams: { member: view.id, today: view.today.saving, amount: p.amount } }
      }
      return { status: 'ok' }
    case 'repayment':
      if (view.loanNow === 0) return { status: 'check', note: `${view.name} has no loan to repay.`, noteKey: 'noLoan', noteParams: { member: view.id } }
      if (p.amount > view.loanNow) {
        return { status: 'check', note: `${view.name} owes only ${rupees(view.loanNow)}. ${rupees(p.amount)} is more than her loan. Say it again?`, noteKey: 'owesOnly', noteParams: { member: view.id, owed: view.loanNow, amount: p.amount } }
      }
      return { status: 'ok' }
    case 'interest': {
      const owed = Math.round(view.loan * 0.01)
      if (view.loan === 0) return { status: 'check', note: `${view.name} had no loan, so no interest is due.`, noteKey: 'interestNoLoan', noteParams: { member: view.id } }
      if (p.amount > owed * 2 + 10) {
        return { status: 'check', note: `Interest due is about ${rupees(owed)} (1% a month). ${rupees(p.amount)} looks high.`, noteKey: 'interestHigh', noteParams: { owed, amount: p.amount } }
      }
      return { status: 'ok' }
    }
    case 'loan':
      if (p.amount > cash) {
        return { status: 'check', note: `The group has only ${rupees(cash)} in hand. A ${rupees(p.amount)} loan is more than that.`, noteKey: 'cashShort', noteParams: { cash, amount: p.amount } }
      }
      if (view.loanNow > 0) {
        return { status: 'check', note: `${view.name} still owes ${rupees(view.loanNow)}. Give a second loan anyway?`, noteKey: 'secondLoan', noteParams: { member: view.id, owed: view.loanNow } }
      }
      return { status: 'ok' }
  }
}

let seq = 0
const nextId = () => `e${Date.now().toString(36)}${(seq++).toString(36)}`

export function reducer(state: LedgerState, action: Action): LedgerState {
  switch (action.type) {
    case 'hear': {
      const text = action.text.trim()
      if (!text) return state
      const parsed = parseUtterance(text, MEMBERS)
      if (!parsed.length) return { ...state, lastHeard: text, missed: text }
      const entries = [...state.entries]
      for (const p of parsed) {
        const verdict = check(p, entries)
        entries.push({ id: nextId(), ...p, ...verdict, heard: text })
      }
      return { ...state, entries, lastHeard: text, missed: null, closed: false }
    }
    case 'confirm':
      return {
        ...state,
        entries: state.entries.map((e) =>
          e.id === action.id && e.memberId ? { ...e, status: 'ok', note: undefined, noteKey: undefined, noteParams: undefined } : e,
        ),
      }
    case 'remove':
      return { ...state, entries: state.entries.filter((e) => e.id !== action.id) }
    case 'assign': {
      const others = state.entries.filter((e) => e.id !== action.id)
      return {
        ...state,
        entries: state.entries.map((e) => {
          if (e.id !== action.id) return e
          const fixed = { ...e, memberId: action.memberId, heardName: undefined }
          const v = check(fixed, others)
          return { ...fixed, status: v.status, note: v.note, noteKey: v.noteKey, noteParams: v.noteParams }
        }),
      }
    }
    case 'close':
      return { ...state, closed: true }
    case 'reset':
      return { ...initialState, groupName: state.groupName }
    case 'rename':
      return { ...state, groupName: action.name.trim() || GROUP.name }
  }
}

/* ---------- What Baithak says out loud, in the meeting's language ---------- */

export function memberName(m: Pick<Member, 'name' | 'nameHi' | 'nameBn' | 'nameTa'>, lang: Lang): string {
  return lang === 'hi' || lang === 'mr' ? m.nameHi : lang === 'bn' ? m.nameBn : lang === 'ta' ? m.nameTa : m.name
}

export function readBack(e: Entry, lang: Lang = 'hi'): string {
  const m = MEMBERS.find((x) => x.id === e.memberId)
  const v = VOICE[lang]
  if (!m) return v.apology
  const line = v.readBack(memberName(m, lang), TYPE_WORDS[lang][e.type], e.amount)
  return e.status === 'check' ? line + v.check : line
}

export function meetingSummary(entries: Entry[], lang: Lang = 'hi'): { intro: string; members: Array<{ id: MemberId; text: string }> } {
  const v = VOICE[lang]
  return {
    intro: v.summary(totals(entries)),
    members: memberViews(entries).map((m) => ({ id: m.id, text: v.member(memberName(m, lang), m.savingsNow, m.loanNow) })),
  }
}

export function personalCall(memberId: MemberId, entries: Entry[], lang: Lang = 'hi'): string[] {
  const m = memberViews(entries).find((x) => x.id === memberId)!
  const c = VOICE[lang].call
  const lines = [c.hello(memberName(m, lang))]
  if (m.today.saving) lines.push(c.saved(m.today.saving))
  if (m.today.repayment) lines.push(c.repaid(m.today.repayment, m.today.interest))
  if (m.today.loan) lines.push(c.loan(m.today.loan))
  lines.push(c.total(m.savingsNow))
  lines.push(m.loanNow ? c.loanLeft(m.loanNow) : c.noLoan)
  return lines
}

/* ---------- Panchasutra: the five habits banks look for ---------- */

export interface Sutra {
  key: string
  name: string
  hi: string
  value: string
  detail: string
  met: boolean
}

export function panchasutra(state: LedgerState): Sutra[] {
  const views = memberViews(state.entries)
  const t = totals(state.entries)
  const metToday = state.entries.some((e) => e.status === 'ok')
  const held = GROUP.pastMeetingsHeld + (metToday ? 1 : 0)
  const weeks = GROUP.pastWeeks + 1
  const saved = views.filter((m) => m.today.saving > 0).length
  const borrowers = views.filter((m) => m.due)
  const repaid = borrowers.filter((m) => m.today.repayment >= (m.due?.kist ?? 0)).length
  const lentShare = Math.round((t.lentOut / t.fund) * 100)

  return [
    { key: 'meet', name: 'Regular meetings', hi: 'नियमित बैठक', value: `${held}/${weeks}`, detail: 'meetings held in the last 12 weeks', met: held / weeks >= 0.8 },
    { key: 'save', name: 'Regular savings', hi: 'नियमित बचत', value: `${saved}/${views.length}`, detail: 'members saved today', met: saved / views.length >= 0.8 },
    { key: 'lend', name: 'Internal lending', hi: 'आपसी लेन-देन', value: `${lentShare}%`, detail: 'of the fund is out as loans', met: lentShare >= 20 },
    { key: 'repay', name: 'Timely repayment', hi: 'समय पर वापसी', value: `${repaid}/${borrowers.length}`, detail: 'instalments due today were paid', met: repaid === borrowers.length },
    { key: 'books', name: 'Books up to date', hi: 'हिसाब पूरा', value: state.closed ? 'Read out' : 'Open', detail: state.closed ? 'books read aloud to the group' : 'read the books aloud to close them', met: state.closed },
  ]
}
