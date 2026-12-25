import test from 'node:test'
import assert from 'node:assert/strict'

test('irregular audio blocks emit only pitch or null and drop gaps', async t => {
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
    processor = new Processor()
  }
  await import('../dist/worklet.js')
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
