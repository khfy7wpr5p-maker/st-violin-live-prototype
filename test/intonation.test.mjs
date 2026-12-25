import test from 'node:test'
import assert from 'node:assert/strict'
import { Intonation, targetHz } from '../dist/intonation.js'

const tone = (cents = 0, rms = 0.2, confidence = 1) =>
  ({ hz: 440 * 2 ** (cents / 1200), rms, confidence })
function feed(tracker, count, frame) {
  return Array.from({ length: count }, () => tracker.update(frame))
}
function events(results) {
  return results.flatMap(result => result?.event ? [result.event] : [])
}

test('target is explicit, signed error is not folded to nearest note', () => {
  assert.equal(targetHz(69, 442), 442)
  assert.ok(Math.abs(targetHz(76) - 659.255) < 0.001)
  for (const [midi, a] of [[-1, 440], [128, 440], [69.5, 440], [69, 0], [69, Infinity]]) {
    assert.throws(() => new Intonation(midi, a), RangeError)
  }
  for (const cents of [-21, 0, 13, 100, 1200]) {
    const tracker = new Intonation(69)
    const results = feed(tracker, 5, tone(cents))
    assert.deepEqual(events(results), ['onset'])
    assert.ok(Math.abs(results.at(-1).cents - cents) < 1e-6)
  }
  const tracker = new Intonation(69, 442)
  assert.ok(feed(tracker, 4, tone()).at(-1).cents < -7)
})

test('vibrato does not advance notes and its center is stable', () => {
  const tracker = new Intonation(69)
  const results = Array.from({length: 100}, (_, i) =>
    tracker.update(tone(12 + 50 * Math.sin(i * Math.PI / 5))))
  assert.deepEqual(events(results), ['onset'])
  assert.equal(results.at(-1).vibrato, true)
  assert.ok(Math.abs(results.at(-1).cents - 12) < 1)
  assert.equal(feed(tracker, 30, tone(12)).at(-1).vibrato, false)
})

test('sustained semitone changes are legato candidates, single outlier is ignored', () => {
  const tracker = new Intonation(69)
  feed(tracker, 10, tone())
  assert.equal(tracker.update(tone(1200)), null)
  assert.deepEqual(events(feed(tracker, 4, tone())), [])
  for (const step of [100, 300, 0]) {
    assert.deepEqual(events(feed(tracker, 12, tone(step))), ['legato'])
  }
})

test('same pitch needs an amplitude dip and recovery or short silence', () => {
  const tracker = new Intonation(69)
  feed(tracker, 10, tone())
  for (const rms of [0.03, 0]) {
    tracker.update(rms ? tone(0, rms) : {hz: null, rms, confidence: 0})
    assert.deepEqual(events(feed(tracker, 12, tone())), ['rebow'])
  }
  assert.deepEqual(events(feed(tracker, 10, tone(0, 0.14))), [])
  feed(tracker, 10, {hz: null, rms: 0, confidence: 0})
  assert.deepEqual(events(feed(tracker, 5, tone(200))), ['onset'])
})

test('untrusted frames and gaps immediately suppress feedback and clear history', () => {
  const tracker = new Intonation(69)
  for (const bad of [null, tone(0, 0.2, 0.89), tone(NaN), tone(0, NaN),
    tone(0, 0.2, Infinity), {hz: null, rms: 0.2, confidence: 0}]) {
    feed(tracker, 5, tone())
    assert.equal(tracker.update(bad), null)
    assert.equal(tracker.update(tone()), null)
    assert.deepEqual(events(feed(tracker, 4, tone())), ['onset'])
  }
})

test('a brief 40% notch recovers, slow dynamics and tremolo do not count as bow changes', () => {
  const tracker = new Intonation(69)
  feed(tracker, 12, tone())
  tracker.update(tone(0, 0.12))
  assert.deepEqual(events(feed(tracker, 6, tone())), ['rebow'])
  const levels = Array.from({length: 120}, (_, i) => 0.16 + 0.05 * Math.cos(i * Math.PI / 5))
  assert.deepEqual(events(levels.map(rms => tracker.update(tone(0, rms)))), [])
  const swell = Array.from({length: 100}, (_, i) => 0.04 + Math.abs(i - 50) * 0.003)
  assert.deepEqual(events(swell.map(rms => tracker.update(tone(0, rms)))), [])
})

test('one unstable pitch shift and silence before a new note do not imply legato', () => {
  const tracker = new Intonation(69)
  feed(tracker, 10, tone())
  tracker.update(tone(100))
  tracker.update(tone(300))
  assert.deepEqual(events(feed(tracker, 5, tone())), [])
  tracker.update({hz: null, rms: 0, confidence: 0})
  assert.deepEqual(events(feed(tracker, 5, tone(100))), ['onset'])
})

test('different vibrato phases never cause a false legato candidate', () => {
  for (const rate of [4, 5, 6, 7]) {
    for (let phase = 0; phase < 16; phase++) {
      const tracker = new Intonation(69)
      const results = Array.from({length: 100}, (_, i) =>
        tracker.update(tone(50 * Math.sin(i * rate * Math.PI / 25 + phase * Math.PI / 8))))
      assert.deepEqual(events(results), ['onset'])
    }
  }
})
