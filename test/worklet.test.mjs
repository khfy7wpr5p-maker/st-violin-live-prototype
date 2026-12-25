import test from 'node:test'
import assert from 'node:assert/strict'

async function createProcessor(t, options) {
  const messages = []
  let processor
  t.after(() => {
    delete globalThis.sampleRate
    delete globalThis.AudioWorkletProcessor
    delete globalThis.registerProcessor
  })
  globalThis.sampleRate = 48000
  globalThis.AudioWorkletProcessor = class {
    port = { postMessage: value => messages.push(value) }
  }
  globalThis.registerProcessor = (name, Processor) => {
    assert.equal(name, 'violin-yin')
    processor = new Processor(options)
  }
  await import('../dist/worklet.js?' + (options ? 'metrics' : 'pitch'))
  return { processor, messages }
}

test('irregular audio blocks emit only pitch or null and drop gaps', async t => {
  const { processor, messages } = await createProcessor(t)
  const audio = Float32Array.from({ length: 1920 }, (_, i) => Math.sin(i * 2 * Math.PI * 440 / 48000))
  processor.process([[audio.subarray(0, 128)]])
  processor.process([])
  processor.process([[audio.subarray(0, 91)]])
  processor.process([[audio.subarray(91)]])
  assert.equal(messages.length, 2)
  for (const value of messages) assert.ok(Math.abs(value - 440) < 1)
  processor.process([[new Float32Array(960)]])
  assert.equal(messages[2], null)
})

test('opt-in observations contain only YIN metrics and signal a gap', async t => {
  const { processor, messages } = await createProcessor(t, {processorOptions: {observations: true}})
  processor.process([[Float32Array.from({length: 960}, (_, i) => Math.sin(i * 2 * Math.PI * 440 / 48000))]])
  processor.process([])
  processor.process([])
  processor.process([[new Float32Array(960)]])
  assert.deepEqual(Object.keys(messages[0]), ['hz', 'rms', 'confidence'])
  assert.ok(messages[0].confidence > 0.99)
  assert.ok(Math.abs(messages[0].rms - 0.707) < 0.02)
  assert.equal(messages[1], null)
  assert.deepEqual(messages[2], {hz: null, rms: 0, confidence: 0})
})
