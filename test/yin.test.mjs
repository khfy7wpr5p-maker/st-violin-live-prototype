import test from 'node:test'
import assert from 'node:assert/strict'
import { Yin } from '../dist/yin.js'

for (const rate of [44100, 48000, 96000]) {
  test('open strings, harmonics, silence and noise at ' + rate, () => {
    const engine = new Yin(rate)
    const samples = new Float32Array(engine.size)
    const run = () => engine.analyze({ samples, sampleRateHz: rate, startSample: 0 })
    for (const hz of [196, 293.665, 440, 659.255]) {
      for (const harmonic of [0, 0.4]) {
        for (let i = 0; i < samples.length; i++) {
          const t = 2 * Math.PI * hz * i / rate
          samples[i] = 0.3 * Math.sin(t) + harmonic * Math.sin(2 * t)
        }
        assert.ok(Math.abs(run() - hz) < 1)
      }
    }
    samples.fill(0)
    assert.equal(run(), null)
    samples.fill(0.3)
    assert.equal(run(), null)
    let seed = 11
    for (let i = 0; i < samples.length; i++) {
      seed = seed * 16807 % 2147483647
      samples[i] = seed / 2147483647 - 0.5
    }
    assert.equal(run(), null)
    assert.throws(() => engine.analyze({samples, sampleRateHz: 8000}), RangeError)
  })
}
test('unsupported sample rates', () => {
  for (const rate of [0, NaN, 384000]) assert.throws(() => new Yin(rate), RangeError)
})
