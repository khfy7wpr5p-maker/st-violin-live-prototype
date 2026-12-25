import { Yin } from '../dist/yin.js'
import { analyzeFrame, summarizeMs } from '../dist/index.js'

const rate = 48000
const engine = new Yin(rate)
const frame = { samples: new Float32Array(engine.size), sampleRateHz: rate, startSample: 0 }
let seed = 42
function fill(hz, mode) {
  for (let i = 0; i < frame.samples.length; i++) {
    const phase = 2 * Math.PI * hz * (frame.startSample + i) / rate
    seed = seed * 16807 % 2147483647
    const sine = 0.3 * Math.sin(phase)
    const noise = 0.04 * (seed / 2147483647 - 0.5)
    frame.samples[i] = mode === 'sine' ? sine : sine + 0.4 * Math.sin(2 * phase) + noise
  }
  frame.startSample += frame.samples.length
}
for (let i = 0; i < 100; i++) {
  fill(196, 'sine')
  analyzeFrame(engine, frame)
}
for (const mode of ['sine', 'harmonic-noise']) {
  for (const hz of [195.998, 293.665, 440, 659.255]) {
    const times = []
    let misses = 0
    let octaves = 0
    let maxError = 0
    for (let n = 0; n < 200; n++) {
      fill(hz, mode)
      const start = performance.now()
      const pitch = analyzeFrame(engine, frame)
      times.push(performance.now() - start)
      if (pitch === null) {
        misses++
        continue
      }
      const error = Math.abs(1200 * Math.log2(pitch / hz))
      if (Math.abs(error - 1200) <= 50) octaves++
      maxError = Math.max(maxError, Math.abs(hz - pitch))
    }
    console.log({ mode, hz, misses, octaves, maxError, ...summarizeMs(times) })
  }
}
