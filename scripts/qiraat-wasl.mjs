// A reading that is heard only when a verse is joined to the next («الرَّحِيمِ مَالِكِ», 1:3-4) stands at both verses, with the
// recording of the first alone. This adds the recording of the second: [text, rawis, audio, audioRawi, next audio].
//
// The build calls it; to redo it on the data as it is: node scripts/qiraat-wasl.mjs
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'

// The openings that only the Kufan count makes a verse of their own: in the other mushafs file 001 has the next verse in it
const KUFI_OPENING = new Set([19, 29, 36]) // كهيعص، الم، يس
const KUFI = new Set(['عاصم', 'حمزة', 'الكسائي', 'خلف'])

// The mushafs are recorded verse by verse, and the reciter stops at the end of each. These are the readings (verse → folders
// of the recordings) whose difference is then not heard: it is in the joining itself, or nothing else sets the reading
// apart from another one of the place. No recording is better there than one of something else; the text says it.
const NOT_HEARD = {
  '1:3': ['272'], // idgham of the two meems
  '19:1': ['280', '277'], // idgham of صاد in ذكر (in the mushafs that have both in one file it is kept)
  '19:53': ['272', '277'], // the reciter stops at نبيا; the tanween without ghunna
  '26:134': ['261'], // naql
  '33:68': ['277'], // the tanween without ghunna
  '36:1': ['288', '277'], // idgham of سين in the waw
  '40:35': ['277'], // the tanween without ghunna
  '42:11': ['272', '261', '273'], // idgham of the ra, or its weight: stopped on after a ya, all read it light
  '47:13': ['261', '283'], // the meem lengthened before a hamza
  '51:15': ['261'], // naql
  '52:23': ['272', '277', '270', '283', '273'], // the vowel of تأثيم, which a stop takes away
  '71:16': ['277'], // the tanween without ghunna
  '79:30': ['261', '272', '32', '288', '277', '269'], // the length of the madd before أخرج
  '101:10': ['286'], // the ha is left out in joining alone
}

export function addNextAudio(v, rawis) {
  let places = 0
  for (const [at, { w }] of Object.entries(v)) {
    const [s, a] = at.split(':').map(Number)
    for (const word of w) {
      const same = v[`${s}:${a + 1}`]?.w.find(x => x[0] === 1 && x[2] === word[2] && JSON.stringify(x[3]) === JSON.stringify(word[3]))
      if (!same) continue
      places++
      for (const f of word[3]) {
        if (f[2] && NOT_HEARD[at]?.includes(f[2].split('/').at(-2))) f.length = 2
        if (!f[2]) continue
        if (a === 1 && KUFI_OPENING.has(s) && !KUFI.has(rawis[f[3]][1])) continue
        // each mushaf numbers its files by its own count of the verses, so the next verse is the next number in it
        f[4] = f[2].replace(/(\d{3})\.mp3$/, (_, n) => `${String(Number(n) + 1).padStart(3, '0')}.mp3`)
      }
      same[3] = word[3]
    }
  }
  return places
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const path = new URL('../backend/app/data/qiraat.json', import.meta.url)
  const d = JSON.parse(fs.readFileSync(path, 'utf8'))
  for (const { w } of Object.values(d.v)) for (const x of w) for (const f of x[3]) f.length = Math.min(f.length, 4)
  console.log(`Readings across two verses: ${addNextAudio(d.v, d.rawis)}`)
  fs.writeFileSync(path, JSON.stringify(d))
}
