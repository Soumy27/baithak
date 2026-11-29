# Baithak · books that speak back

A voice ledger for women's self-help groups (SHGs) in India. Built for **India Runs on Voice**, a Scaler × Wispr Flow hackathon (Round 2, Livelihoods theme).

About 10 crore women in India save and lend through self-help groups. Every week they meet, put money into a tin box, and press a thumb beside a register many of them cannot read. Baithak replaces that register with speech:

1. **The bookkeeper speaks.** *"Rekha 500 kist, 15 byaaj"* (Rekha repaid ₹500 and ₹15 interest) in Hindi, English or Hinglish.
2. **The row fills itself.** Names in Devanagari or Roman letters; amounts as digits or words (*पाँच सौ*, *dedh hazaar*).
3. **The sums are checked.** A repayment larger than the loan, an unknown name, a loan bigger than the cash in hand or an unusual saving waits for a yes before it reaches the book.
4. **Everyone hears it.** Every line is read back at once. At the end the whole book is read aloud, and each member can get a call on her keypad phone with her own balance.
5. **Bank-readiness.** Baithak scores the group on the five Panchasutra habits that banks and the livelihoods mission use before lending to a group.

## Run it (no keys, no server)

```bash
npm install
npm run dev
```

Open the printed URL and press the ring to speak. Baithak has two speech engines, both without keys:

| Engine | Where it works | Languages | Needs |
| --- | --- | --- | --- |
| **Chrome speech** | Google Chrome, Microsoft Edge | Hindi, English, Hinglish | an internet connection |
| **Offline, on this phone** | any modern browser with a microphone | Hindi | the 42 MB model in `public/models/` |

If the browser can't reach Chrome's speech service (Brave, Arc, Electron apps), Baithak switches to the offline engine by itself. The offline engine is [Vosk](https://alphacephei.com/vosk/) running as WebAssembly in a worker, limited to the meeting's own words (member names, *बचत*, *किस्त*, *ब्याज*, *लोन*, Hindi numbers), which is what makes a small model accurate. The model ships in the repo; if it is missing, fetch it once with:

```bash
npm run model   # downloads vosk-model-small-hi-0.22 (Apache 2.0) into public/models/
```

You can always tap the sample lines or type instead of speaking.

```bash
npm test        # 31 tests: Hindi number words, the parser, the ledger checks and the bank score
npm run build   # production build in dist/
```

There are no environment variables. Speech recognition and speech output use the browser's own engines, and the books are kept in `localStorage` on the device.

## Try this demo script

1. In the meeting section, tap **Sunita 100 bachat, Rekha 100 bachat, Meena 100 bachat**. Three rows fill and are read back in Hindi.
2. Say or tap **Rekha 500 kist, 15 byaaj**: her loan drops from ₹1,500 to ₹1,000.
3. Tap **Pushpa 5000 kist**: Baithak refuses it, because she only owes ₹2,500.
4. Tap **Geeta Savitri Anita Radha Laxmi sabki 100 bachat**: one sentence, five savings.
5. Press **Read the books aloud**. Each row lights up as it is read; the bank score's last habit turns on.
6. In **Call a member**, pick Rekha and press the green key.

## How it works

| File | What it does |
| --- | --- |
| `src/lib/numbers.ts` | Spoken amounts → numbers: Devanagari digits, Hindi and English number words, *dedh*, *dhai*, *saadhe*, *sava*. |
| `src/lib/parser.ts` | One spoken line → ledger entries. Fuzzy name matching (one-letter slips), a run of names shares an amount, keyword before or after the number, the usual saving when no amount is said. |
| `src/lib/ledger.ts` | The book: balances, cash in hand, the checks, what is read aloud, the personal call, and the Panchasutra score. |
| `src/lib/speech.ts` | Web Speech API wrappers (recognition in `hi-IN` / `en-IN`, Hindi voice for read-back). |
| `src/lib/offlineSpeech.ts` | Offline Hindi recognition with Vosk (WebAssembly), restricted to the meeting vocabulary. Loaded only when needed. |
| `src/lib/store.tsx` | Shared state, persistence, and the listening loop. |
| `src/components/` | The page: hero with a live mini ledger, the meeting room, the keypad phone, the bank score. |

The group, names, phone numbers and balances are sample data (`src/lib/group.ts`). They add up: a fund of ₹23,260, ₹7,000 lent out, ₹16,260 in hand.

## What it depends on, and what comes next

- **Speech recognition:** Chrome's built-in engine online, and Vosk's small Hindi model fully offline on the device. Next: a stronger Indian-language model such as AI4Bharat IndicConformer or Bhashini, and offline models for more languages.
- **Calls:** simulated in the browser. For the field: an outbound-call provider (Exotel or Twilio) that phones each member after the meeting. Incoming calls are free for her.
- **Languages next:** Bhojpuri, Marathi, Bengali, Tamil.
- **Launch path:** pilot with 20 groups through one NGO or a state livelihoods mission cluster, then sell verified group records to banks and lenders. Free for the women.

## Credits

Photographs, used under their licences:

- "India - Faces - Rural women driving their own change 1" by McKay Savage, CC BY 2.0, via Wikimedia Commons
- "Women self help group foundation" by Pondicherry17, CC BY-SA 4.0, via Wikimedia Commons
- "Bamari and Bedi, SHG treasurer and president" by Find Your Feet, CC BY 2.0, via Flickr
- "HiH - SHG Meeting - 08-08-21 - 08" by mckaysavage, CC BY 2.0, via Flickr

Offline speech model: vosk-model-small-hi-0.22 by Alpha Cephei, Apache 2.0.

Type: Chillax (Indian Type Foundry, via Fontshare) and Mukta (Google Fonts).
