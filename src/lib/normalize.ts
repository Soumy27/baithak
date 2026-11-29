// Speech engines spell the same Hindi word several ways: पांच / पाँच, किस्त / किश्त,
// हज़ार / हजार, मीना / मीणा, ब्याज / व्याज, byaaj / byaj. Matching on a folded form
// makes all of them the same word.

export function fold(word: string): string {
  if (/[ऀ-ॿ]/.test(word)) {
    return word
      .normalize('NFC')
      .replace(/़/g, '') // nukta: ज़ → ज
      .replace(/[ँं]/g, '') // chandrabindu, anusvara: पाँच / पांच → पाच
      .replace(/ी/g, 'ि') // ी → ि
      .replace(/ू/g, 'ु') // ू → ु
      .replace(/ई/g, 'इ') // ई → इ
      .replace(/ऊ/g, 'उ') // ऊ → उ
      .replace(/[शष]/g, 'स') // श ष → स
      .replace(/ण/g, 'न') // ण → न
      .replace(/व/g, 'ब') // व → ब
      .replace(/ड़?/g, 'ड') // ड़ handled by nukta
      .replace(/्$/g, '') // trailing halant
  }
  return word
    .toLowerCase()
    .replace(/aa/g, 'a')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/sh/g, 's')
    .replace(/w/g, 'v')
    .replace(/([a-z])\1+/g, '$1') // doubled letters (not digits): bachhat, sattar
}

/** Returns a copy of a word map keyed by folded words. */
export function foldKeys<T>(map: Record<string, T>): Record<string, T> {
  const out: Record<string, T> = {}
  for (const [k, v] of Object.entries(map)) out[fold(k)] = v
  return out
}
