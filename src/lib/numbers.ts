import { foldKeys } from './normalize'

// Turns spoken Hindi / Hinglish / English amounts into numbers.
// "पाँच सौ" -> 500, "do hazaar" -> 2000, "dedh hazaar" -> 1500, "1,200" -> 1200.

const DEVANAGARI_DIGITS: Record<string, string> = {
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
}

export function toAsciiDigits(text: string): string {
  return text
    .replace(/[०-९]/g, (d) => DEVANAGARI_DIGITS[d] ?? d)
    .replace(/[\u09e6-\u09ef]/g, (d) => String(d.charCodeAt(0) - 0x09e6)) // Bengali
    .replace(/[\u0be6-\u0bef]/g, (d) => String(d.charCodeAt(0) - 0x0be6)) // Tamil
}

// Word -> value for units (1-99). Romanised spellings vary a lot, so list the common ones.
const UNITS: Record<string, number> = foldKeys({
  // Devanagari
  'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'पाँच': 5, 'छह': 6, 'छः': 6, 'छे': 6,
  'सात': 7, 'आठ': 8, 'नौ': 9, 'दस': 10, 'ग्यारह': 11, 'बारह': 12, 'पंद्रह': 15, 'पन्द्रह': 15,
  'बीस': 20, 'पच्चीस': 25, 'तीस': 30, 'पैंतीस': 35, 'चालीस': 40, 'पैंतालीस': 45,
  'पचास': 50, 'साठ': 60, 'सत्तर': 70, 'पचहत्तर': 75, 'अस्सी': 80, 'नब्बे': 90,
  // Romanised Hindi
  ek: 1, do: 2, teen: 3, tin: 3, char: 4, chaar: 4, panch: 5, paanch: 5, pach: 5,
  chhe: 6, che: 6, chhah: 6, saat: 7, sat: 7, aath: 8, ath: 8, nau: 9, das: 10,
  gyarah: 11, barah: 12, pandrah: 15, bees: 20, bis: 20, pachchis: 25, pachis: 25,
  tees: 30, tis: 30, chalis: 40, chaalis: 40, pachas: 50, pachaas: 50, saath: 60,
  sattar: 70, assi: 80, nabbe: 90,
  // Marathi
  'दोन': 2, 'पाच': 5, 'सहा': 6, 'नऊ': 9, 'दहा': 10, 'पंधरा': 15, 'वीस': 20, 'पंचवीस': 25, 'चाळीस': 40, 'पन्नास': 50, 'ऐंशी': 80, 'नव्वद': 90,
  // Bengali
  'এক': 1, 'দুই': 2, 'দু': 2, 'তিন': 3, 'চার': 4, 'পাঁচ': 5, 'ছয়': 6, 'সাত': 7, 'আট': 8, 'নয়': 9, 'দশ': 10,
  'পনেরো': 15, 'পনের': 15, 'কুড়ি': 20, 'বিশ': 20, 'পঁচিশ': 25, 'ত্রিশ': 30, 'তিরিশ': 30, 'চল্লিশ': 40, 'পঞ্চাশ': 50, 'ষাট': 60, 'সত্তর': 70, 'আশি': 80, 'নব্বই': 90,
  // Tamil
  'ஒன்று': 1, 'ஒரு': 1, 'இரண்டு': 2, 'மூன்று': 3, 'நான்கு': 4, 'ஐந்து': 5, 'ஆறு': 6, 'ஏழு': 7, 'எட்டு': 8, 'ஒன்பது': 9, 'பத்து': 10,
  'பதினைந்து': 15, 'இருபது': 20, 'இருபத்தைந்து': 25, 'முப்பது': 30, 'நாற்பது': 40, 'ஐம்பது': 50, 'அறுபது': 60, 'எழுபது': 70, 'எண்பது': 80, 'தொண்ணூறு': 90,
  // English
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70,
  eighty: 80, ninety: 90,
})

// Fractions that multiply the next scale word: "dedh hazaar" = 1.5 * 1000.
const FRACTIONS: Record<string, number> = foldKeys({
  'दीड': 1.5, 'अडीच': 2.5, 'দেড়': 1.5, 'আড়াই': 2.5,
  'डेढ़': 1.5, 'डेढ': 1.5, 'ढाई': 2.5, 'साढ़े': 0.5, 'सवा': 0.25,
  dedh: 1.5, derh: 1.5, dhai: 2.5, adhai: 2.5, sava: 0.25, sawa: 0.25, saadhe: 0.5, sadhe: 0.5,
})

const SCALES: Record<string, number> = foldKeys({
  'शंभर': 100, 'शे': 100, 'একশো': 100, 'একশ': 100, 'শো': 100, 'শ': 100, 'நூறு': 100, 'ஆயிரம்': 1000,
  'सौ': 100, 'हज़ार': 1000, 'हजार': 1000, 'लाख': 100000,
  sau: 100, hazaar: 1000, hazar: 1000, hajar: 1000, lakh: 100000,
  hundred: 100, thousand: 1000,
})

// Hundreds and thousands said as one word: पाचशे, পাঁচশো, ஐநூறு, இரண்டாயிரம்.
const FUSED: Record<string, number> = foldKeys({
  'दोनशे': 200, 'तीनशे': 300, 'चारशे': 400, 'पाचशे': 500, 'सहाशे': 600, 'सातशे': 700, 'आठशे': 800, 'नऊशे': 900,
  'দুশো': 200, 'দুশ': 200, 'তিনশো': 300, 'চারশো': 400, 'পাঁচশো': 500, 'পাঁচশ': 500, 'ছশো': 600, 'সাতশো': 700, 'আটশো': 800, 'নশো': 900,
  'இருநூறு': 200, 'முந்நூறு': 300, 'முன்னூறு': 300, 'நானூறு': 400, 'ஐநூறு': 500, 'அறுநூறு': 600, 'எழுநூறு': 700, 'எண்ணூறு': 800, 'தொள்ளாயிரம்': 900,
  'இரண்டாயிரம்': 2000, 'மூவாயிரம்': 3000, 'நாலாயிரம்': 4000, 'ஐயாயிரம்': 5000, 'பத்தாயிரம்': 10000,
})

export function isNumberWord(token: string): boolean {
  return token in UNITS || token in FRACTIONS || token in SCALES || token in FUSED || /^\d[\d,]*(\.\d+)?$/.test(token)
}

/** Expects tokens already folded (see normalize.ts), as `tokenize` returns them. */
/**
 * Reads a run of number tokens starting at `start` and returns the value and
 * how many tokens were used. Returns null if tokens[start] is not a number.
 */
export function readNumber(tokens: string[], start: number): { value: number; used: number } | null {
  const first = tokens[start]
  if (first === undefined || !isNumberWord(first)) return null

  let total = 0
  let current = 0
  let fraction = 0
  let afterScale = false
  let i = start

  while (i < tokens.length && isNumberWord(tokens[i])) {
    const t = tokens[i]
    if (/^\d[\d,]*(\.\d+)?$/.test(t)) {
      const n = Number(t.replace(/,/g, ''))
      // A digit right after a finished scale ("2000 500") starts a new number.
      if (current !== 0 || (total !== 0 && i > start)) break
      current = n
    } else if (t in FUSED) {
      const v = FUSED[t]
      if (v >= 1000) {
        if (current !== 0 || total !== 0) break
        total += v
        afterScale = true
        i++
        continue
      }
      if (current !== 0) break
      current = v
      afterScale = true
      i++
      continue
    } else if (t in FRACTIONS) {
      if (current !== 0) break
      fraction = FRACTIONS[t]
    } else if (t in UNITS) {
      if (afterScale && current !== 0 && UNITS[t] < 100) current += UNITS[t]
      else if (afterScale && current === 0 && total !== 0) current = UNITS[t]
      else if (current !== 0) break
      else current = UNITS[t]
    } else if (t in SCALES) {
      const scale = SCALES[t]
      if (fraction && current) {
        // "saadhe teen sau" -> (3 + 0.5) * 100, "sava do sau" -> 225
        current = (current + fraction) * scale
      } else if (fraction) {
        // "dedh hazaar" -> 1.5 * 1000
        current = fraction * scale
      } else {
        current = (current || 1) * scale
      }
      fraction = 0
      afterScale = true
      i++
      if (scale >= 1000) {
        total += current
        current = 0
      }
      continue
    }
    afterScale = false
    i++
  }

  const value = Math.round(total + current)
  if (value === 0 && fraction === 0) return null
  return { value, used: i - start }
}
