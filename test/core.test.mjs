import test from 'node:test'
import assert from 'node:assert/strict'
import { analyzeFrame, summarizeMs } from '../dist/index.js'

const frame = { samples: new Float32Array(128), sampleRateHz: 48000, startSample: 0 }

test('the caller selects the engine and silence is explicit', () => {
  const silent = { analyze: input => {
    assert.equal(input, frame)
    return null
  } }
  assert.equal(analyzeFrame(silent, frame), null)
  assert.equal(analyzeFrame({ analyze: () => 440 }, frame), 440)
})

test('invalid inputs never reach an engine', () => {
  for (const patch of [{samples: new Float32Array()}, {sampleRateHz: 0},
    {sampleRateHz: Infinity}, {startSample: -1}, {startSample: 0.1}]) {
    assert.throws(() => analyzeFrame({analyze: () => assert.fail()}, {...frame, ...patch}), RangeError)
  }
})

test('invalid estimates cannot be mistaken for silence', () => {
  for (const hz of [0, -1, NaN, Infinity, 24001]) {
    assert.throws(() => analyzeFrame({ analyze: () => hz }, frame), RangeError)
  }
})

test('nearest rank p50 and p95 preserve input order', () => {
  const values = Object.freeze(Array.from({length: 20}, (_, i) => 20 - i))
  assert.deepEqual(summarizeMs(values), {count: 20, p50: 10, p95: 19})
  assert.deepEqual(summarizeMs([0]), {count: 1, p50: 0, p95: 0})
})

test('missing and invalid timing data do not yield a success', () => {
  assert.equal(summarizeMs([]), null)
  for (const value of [-1, NaN, Infinity]) assert.throws(() => summarizeMs([value]), RangeError)
})
