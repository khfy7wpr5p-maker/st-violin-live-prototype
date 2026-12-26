import test from 'node:test'
import assert from 'node:assert/strict'
import { startMic, startIntonation, startFollowing, startPractice } from '../dist/mic.js'

test('unavailable input', async () => {
  assert.equal((await startMic(() => {})).status, 'unsupported')
})

test('microphone refusal, initialization failure and cleanup', async t => {
  let stopped = 0
  let closed = 0
  let mode = 'denied'
  let node
  const track = new EventTarget()
  Object.assign(track, { readyState: 'live', stop() { stopped++ } })
  const stream = { getTracks: () => [track], getAudioTracks: () => [track] }
  const devices = {
    async getUserMedia() {
      if (mode === 'denied') throw new DOMException('blocked', 'NotAllowedError')
      return stream
    }
  }
  class Context {
    audioWorklet = { addModule() { if (mode === 'fail') throw new Error('load failure') } }
    resume() {}
    close() { closed++ }
    createMediaStreamSource() { return { connect() {}, disconnect() {} } }
  }
  class Worklet {
    port = { close() {} }
    constructor() { node = this }
  }
  t.after(() => {
    delete navigator.mediaDevices
    delete globalThis.AudioContext
    delete globalThis.AudioWorkletNode
  })
  navigator.mediaDevices = devices
  globalThis.AudioContext = Context
  globalThis.AudioWorkletNode = Worklet
  const events = []
  const start = () => startMic(value => events.push(value))
  assert.equal((await start()).status, 'denied')
  assert.equal(stopped, 0)
  mode = 'fail'
  assert.equal((await start()).status, 'unavailable')
  assert.equal(stopped, 1)
  assert.equal(closed, 1)
  mode = 'ok'
  const session = await start()
  assert.equal(session.status, 'running')
  node.port.onmessage({ data: 440 })
  track.dispatchEvent(new Event("mute"))
  assert.deepEqual(events, [440, null])
  track.dispatchEvent(new Event('ended'))
  await session.stop()
  assert.equal(node.port.onmessage, null)
  assert.equal(stopped, 2)
  assert.equal(closed, 2)
  assert.deepEqual(events, [440, null, null])
  const next = await start()
  node.onprocessorerror()
  await next.stop()
  assert.equal(stopped, 3)
  assert.equal(closed, 3)
  const readings = []
  const live = await startIntonation(69, reading => readings.push(reading), 442)
  for (let i = 0; i < 3; i++) node.port.onmessage({ data: {hz: 442, rms: 0.2, confidence: 1} })
  assert.equal(readings[2].cents, 0)
  assert.equal(readings[2].event, "onset")
  await live.stop()
  const locations = []
  const follow = await startFollowing([{ index: 0, midi: 69, beat: 1, measure: "1", quarter: 0, duration: 1 }], value => locations.push(value))
  for (let i = 0; i < 3; i++) node.port.onmessage({ data: {hz: 440, rms: 0.2, confidence: 1} })
  assert.equal(locations.at(-1).position.index, 0)
  await follow.stop()
  const abort = new AbortController()
  const results = []
  const score = [{ index: 0, midi: 69, beat: 1, measure: "1", quarter: 0, duration: 1 }]
  const run = () => startPractice(score, 440, (loc,pitch) => results.push([loc,pitch]), () => results.push("ended"), abort.signal)
  const practice = await run()
  assert.equal(practice.status, "running")
  for (let i = 0; i < 3; i++) node.port.onmessage({ data: {hz: 440, rms: 0.2, confidence: 1} })
  assert.equal(results[2][1].hz,440)
  node.onprocessorerror()
  assert.equal(results.at(-1),"ended")
  abort.abort()
  const prior = stopped
  assert.equal((await run()).status,"unavailable")
  assert.equal(stopped,prior + 1)
})
