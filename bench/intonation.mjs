import { Yin } from '../dist/yin.js'
import { Intonation, targetHz } from '../dist/intonation.js'

function trial(midi, a4) {
  const tracker = new Intonation(midi, a4)
  const engine = new Yin(48000)
  const samples = new Float32Array(engine.size)
  let phase = 0
  let startSample = 0
  return (cents, amplitude = 0.3) => {
    for (let i = 0; i < samples.length; i++) {
      const offset = typeof cents === 'function' ? cents((startSample + i) / 48000) : cents
      phase += 2 * Math.PI * targetHz(midi, a4) * 2 ** (offset / 1200) / 48000
      samples[i] = amplitude * Math.sin(phase)
    }
    const hz = engine.analyze({samples, sampleRateHz: 48000, startSample})
    startSample += samples.length
    return tracker.update({ hz, rms: engine.rms, confidence: engine.confidence })
  }
}

const errors = []
let missing = 0
for (const a of [440, 442]) {
  for (const midi of [55, 62, 69, 76]) {
    for (const cents of [-25, 0, 25]) {
      const frame = trial(midi, a)
      for (let i = 0; i < 52; i++) {
        const result = frame(cents)
        if (i < 2) continue
        if (result) errors.push(Math.abs(result.cents - cents))
        else missing++
      }
    }
  }
}
errors.sort((a, b) => a - b)
console.log('steady', { count: errors.length, missing, median: errors[Math.ceil(errors.length / 2) - 1], max: errors.at(-1) })

for (const rate of [4, 5, 6, 7]) {
  for (const depth of [30, 50]) {
    const frame = trial(69, 440)
    const results = Array.from({length: 100}, () => frame(t => depth * Math.sin(2 * Math.PI * rate * t)))
    const falseTransitions = results.filter(r => r?.event && r.event !== 'onset').length
    console.log('vibrato', {rate, depth, falseTransitions, detected: results.filter(r => r?.vibrato).length})
  }
}
for (const low of [0, 0.06, 0.18, 0.24]) {
  const frame = trial(69, 440)
  let hits = 0
  let extras = 0
  for (let i = 0; i < 20; i++) {
    for (let n = 0; n < 16; n++) {
      const result = frame(0, n === 12 ? low : 0.3)
      if (result?.event !== 'rebow') continue
      if (n === 13) hits++
      else extras++
    }
  }
  console.log('rebow', { low, missed: 20 - hits, extras })
}
const legato = trial(69, 440)
const changes = []
for (let i = 0; i < 420; i++) {
  const result = legato(Math.floor(i / 20) % 2 * 100)
  if (result?.event === 'legato') changes.push(i)
}
console.log('legato', { hits: changes.length, delaysMs: changes.map((i, n) => (i + 1 - (n + 1) * 20) * 20) })
