import { describe, expect, it } from 'vitest'
import { readNumber } from './numbers'
import { tokenize } from './parser'
import { parseUtterance } from './parser'
import { MEMBERS } from './group'
import { initialState, reducer, totals, panchasutra, memberViews } from './ledger'

const num = (s: string) => readNumber(tokenize(s), 0)?.value

describe('spoken numbers', () => {
  it.each([
    ['500', 500],
    ['1,200', 1200],
    ['पाँच सौ', 500],
    ['do hazaar', 2000],
    ['dedh hazaar', 1500],
    ['ढाई सौ', 250],
    ['saadhe teen sau', 350],
    ['do hazaar paanch sau', 2500],
    ['तीस', 30],
    ['१००', 100],
  ])('%s → %i', (text, value) => {
    expect(num(text)).toBe(value)
  })
})

describe('parser', () => {
  const p = (t: string) => parseUtterance(t, MEMBERS).map((e) => [e.memberId, e.type, e.amount])

  it('reads a saving', () => {
    expect(p('Sunita 100 bachat')).toEqual([['sunita', 'saving', 100]])
  })

  it('reads repayment and interest together', () => {
    expect(p('Rekha 500 kist, 15 byaaj')).toEqual([
      ['rekha', 'repayment', 500],
      ['rekha', 'interest', 15],
    ])
  })

  it('reads Devanagari with number words', () => {
    expect(p('कमला पाँच सौ किस्त, तीस ब्याज')).toEqual([
      ['kamla', 'repayment', 500],
      ['kamla', 'interest', 30],
    ])
  })

  it('reads keyword before amount', () => {
    expect(p('Meena ko loan 2000')).toEqual([['meena', 'loan', 2000]])
    expect(p('Meena ko 2000 loan')).toEqual([['meena', 'loan', 2000]])
  })

  it('shares one amount across a run of names', () => {
    expect(p('Geeta Savitri Anita sabki 100 bachat')).toEqual([
      ['geeta', 'saving', 100],
      ['savitri', 'saving', 100],
      ['anita', 'saving', 100],
    ])
  })

  it('reads several members in one breath', () => {
    expect(p('Sunita 100 bachat, Rekha 100 bachat, Meena 100 bachat')).toHaveLength(3)
  })

  it('uses the usual saving when no amount is said', () => {
    const [e] = parseUtterance('Radha bachat', MEMBERS)
    expect(e).toMatchObject({ memberId: 'radha', amount: 100, assumed: true })
  })

  it('tolerates a one-letter slip in a name', () => {
    expect(p('Sunitha 100 bachat')).toEqual([['sunita', 'saving', 100]])
  })

  it('keeps an unknown name for the bookkeeper to fix', () => {
    const [e] = parseUtterance('Kavita 100 bachat', MEMBERS)
    expect(e).toMatchObject({ memberId: null, heardName: 'kavita', amount: 100 })
  })

  // What the offline Vosk engine returns: all Devanagari, numbers as words.
  it.each([
    ['सुनीता सौ बचत', [['sunita', 'saving', 100]]],
    ['रेखा पांच सौ किस्त पंद्रह ब्याज', [['rekha', 'repayment', 500], ['rekha', 'interest', 15]]],
    ['मीना को दो हजार लोन', [['meena', 'loan', 2000]]],
    ['गीता सावित्री अनीता सबकी सौ बचत', [['geeta', 'saving', 100], ['savitri', 'saving', 100], ['anita', 'saving', 100]]],
    ['कमला डेढ़ हजार किस्त', [['kamla', 'repayment', 1500]]],
  ])('offline transcript: %s', (text, expected) => {
    expect(p(text)).toEqual(expected)
  })

  // The same words, spelled the ways speech engines actually return them.
  it.each([
    ['रेखा पाँच सौ किश्त पंद्रह व्याज', [['rekha', 'repayment', 500], ['rekha', 'interest', 15]]],
    ['मीणा को दो हज़ार का लोन', [['meena', 'loan', 2000]]],
    ['सुनिता ने सौ रुपए बच्चत', [['sunita', 'saving', 100]]],
    ['Rekha 500 kisht 15 byaj', [['rekha', 'repayment', 500], ['rekha', 'interest', 15]]],
    ['lakshmi 100 bachhat', [['laxmi', 'saving', 100]]],
    ['सुनीता ₹100 बचत', [['sunita', 'saving', 100]]],
  ])('spelling variant: %s', (text, expected) => {
    expect(p(text)).toEqual(expected)
  })

  // Every sample line in every language parses to what it says.
  it.each([
    // Marathi
    ['रेखा 500 हप्ता, 15 व्याज', [['rekha', 'repayment', 500], ['rekha', 'interest', 15]]],
    ['कमला पाचशे हप्ता, तीस व्याज', [['kamla', 'repayment', 500], ['kamla', 'interest', 30]]],
    ['मीनाला 2000 कर्ज', [['meena', 'loan', 2000]]],
    ['सुनीता शंभर बचत', [['sunita', 'saving', 100]]],
    // Bengali
    ['রেখা 500 কিস্তি, 15 সুদ', [['rekha', 'repayment', 500], ['rekha', 'interest', 15]]],
    ['কমলা পাঁচশো কিস্তি, ত্রিশ সুদ', [['kamla', 'repayment', 500], ['kamla', 'interest', 30]]],
    ['মীনাকে 2000 ঋণ', [['meena', 'loan', 2000]]],
    ['সুনীতা ১০০ সঞ্চয়', [['sunita', 'saving', 100]]],
    // Tamil
    ['ரேகா 500 தவணை, 15 வட்டி', [['rekha', 'repayment', 500], ['rekha', 'interest', 15]]],
    ['கமலா ஐநூறு தவணை, முப்பது வட்டி', [['kamla', 'repayment', 500], ['kamla', 'interest', 30]]],
    ['மீனாவுக்கு 2000 கடன்', [['meena', 'loan', 2000]]],
    ['லட்சுமி 100 சேமிப்பாக', [['laxmi', 'saving', 100]]],
    // English
    ['Rekha 500 repayment, 15 interest', [['rekha', 'repayment', 500], ['rekha', 'interest', 15]]],
    ['Kamla five hundred repayment, thirty interest', [['kamla', 'repayment', 500], ['kamla', 'interest', 30]]],
  ])('%s', (text, expected) => {
    expect(p(text)).toEqual(expected)
  })

  it('shares an amount across names in Bengali and Tamil', () => {
    expect(p('গীতা সাবিত্রী অনিতা রাধা লক্ষ্মী সবার 100 সঞ্চয়')).toHaveLength(5)
    expect(p('கீதா சாவித்திரி அனிதா ராதா லட்சுமி எல்லோரும் 100 சேமிப்பு')).toHaveLength(5)
    expect(p('गीता सावित्री अनिता राधा लक्ष्मी सगळ्यांची 100 बचत')).toHaveLength(5)
  })

  it('returns nothing for chatter', () => {
    expect(p('chai pi lo sab log')).toEqual([])
  })
})

describe('ledger', () => {
  const hear = (...lines: string[]) => lines.reduce((s, text) => reducer(s, { type: 'hear', text }), initialState)

  it('opening books add up', () => {
    const t = totals([])
    expect(t.fund).toBe(23260)
    expect(t.lentOut).toBe(7000)
    expect(t.cash).toBe(16260)
  })

  it('flags a repayment larger than the loan', () => {
    const s = hear('Pushpa 5000 kist')
    expect(s.entries[0].status).toBe('check')
    expect(totals(s.entries).repayment).toBe(0)
  })

  it('applies a confirmed entry', () => {
    let s = hear('Sunita 1000 bachat')
    expect(s.entries[0].status).toBe('check')
    s = reducer(s, { type: 'confirm', id: s.entries[0].id })
    expect(memberViews(s.entries).find((m) => m.id === 'sunita')!.savingsNow).toBe(3400)
  })

  it('flags a second loan', () => {
    const s = hear('Rekha 1000 loan')
    expect(s.entries[0].status).toBe('check')
  })

  it('moves the cash box', () => {
    const s = hear('Rekha 500 kist 15 byaaj', 'Meena ko 2000 loan')
    const t = totals(s.entries)
    expect(t.cash).toBe(16260 + 500 + 15 - 2000)
  })

  it('fills the five sutras over a full meeting', () => {
    let s = hear(
      'Sunita Rekha Meena Geeta Kamla Savitri Pushpa Anita Radha Laxmi sabki 100 bachat',
      'Rekha 500 kist 15 byaaj',
      'Kamla 500 kist 30 byaaj',
      'Pushpa 500 kist 25 byaaj',
    )
    s = reducer(s, { type: 'close' })
    expect(panchasutra(s).every((x) => x.met)).toBe(true)
  })
})

