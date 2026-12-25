import test from 'node:test'
import assert from 'node:assert/strict'
import { Follower, LiveFollower } from '../dist/follow.js'

const score = pitches => pitches.map((midi, index) => ({
  index, midi, measure: String(1 + Math.floor(index / 4)), beat: index % 4 + 1,
  quarter: index, duration: 1
}))

test('wrong note holds cursor, same-note attacks count separately and rests do not play notes', () => {
  const f = new Follower(score([69,69,null,71]))
  assert.equal(f.onset(69,0).position.index, 0)
  assert.equal(f.onset(70,150).status, 'uncertain')
  assert.equal(f.onset(69,500).position.index, 1)
  assert.equal(f.silence(800).position.index, 1)
  assert.equal(f.silence(1000).position.index, 2)
  assert.equal(f.silence(1600).position.index, 2)
  assert.equal(f.onset(71,2000).position.index, 3)
})

test('a single wrong note never jumps, two distinct matching notes recover a backward jump', () => {
  const f = new Follower(score([69,71,73,74,76]))
  for (const [i,midi] of [69,71,73,74].entries()) f.onset(midi, i*500)
  assert.equal(f.onset(69,2000).position.index, 3)
  const recovery = f.onset(71,2500)
  assert.equal(recovery.status, 'recovered')
  assert.equal(recovery.position.index, 1)
  assert.equal(recovery.recoveryMs, 500)
  assert.equal(f.onset(74,3000).status, 'uncertain')
  assert.equal(f.onset(76,3500).position.index, 4)
})

test('ambiguous phrases remain lost until a unique continuation', () => {
  const f = new Follower(score([70,69,71,73,69,71,74]))
  assert.equal(f.onset(69,0).position, null)
  assert.equal(f.onset(71,400).status, 'lost')
  assert.equal(f.onset(74,800).position.index, 6)
})

test('tempo follows valid attacks, invalid timing and pitch are rejected', () => {
  const f = new Follower(score([69,71,73,74,76]))
  f.onset(69,0)
  f.onset(71,500)
  f.onset(73,900)
  const faster = f.onset(74,1250)
  assert.ok(faster.bpm > 120 && faster.bpm < 175)
  assert.throws(() => f.onset(76,1200))
  assert.throws(() => f.onset(NaN,1600))
  assert.throws(() => new Follower([]))
})

test('live 20 ms observations ignore a held pitch, untrusted audio and vibrato', () => {
  const live = new LiveFollower(score([69,69,71]), 442)
  const frame = (hz, rms = 0.3, confidence = 1) => live.update({hz, rms, confidence})
  for (let i = 0; i < 30; i++) frame(442)
  assert.equal(frame(442).position.index, 0)
  assert.equal(frame(442,0.3,0.2).status, 'uncertain')
  for (let i = 0; i < 20; i++) frame(442)
  assert.equal(frame(442).position.index, 0)
  frame(442,0.05)
  assert.equal(frame(442).position.index, 1)
  for (let i = 0; i < 20; i++) frame(496.13)
  assert.equal(frame(496.13).position.index, 2)
})

test('an out-of-score substitution can resume on the next timed note, but not on an early guess', () => {
  for (const time of [600, 1000]) {
    const f = new Follower(score([69,71,73,74]))
    f.onset(69,0)
    f.onset(68,500)
    const result = f.onset(73,time)
    if (time === 600) assert.equal(result.status,'lost')
    else {
      assert.equal(result.status,'recovered')
      assert.equal(result.position.index,2)
      assert.equal(result.recoveryMs,500)
    }
  }
})

test('sustained silence alone does not trigger the next note', () => {
  const live = new LiveFollower(score([69,null,71]))
  for (let i = 0; i < 25; i++) live.update({hz:440,rms:0.3,confidence:1})
  const silence = {hz:null,rms:0,confidence:0}
  for (let i = 0; i < 25; i++) live.update(silence)
  assert.equal(live.update(silence).status, 'rest')
  assert.equal(live.update(null).position.index, 1)
  for (let i = 0; i < 4; i++) live.update({hz:494,rms:0.2,confidence:1})
  assert.equal(live.update(silence).position.index, 2)
})

test('live YIN positions count repeated attacks, a rest and a silent gap', async () => {
  const { Yin } = await import('../dist/yin.js')
  const live = new LiveFollower(score([69,69,null,71]))
  const yin = new Yin(48000)
  let sample = 0
  function play(hz, amplitude, frames) {
    let result
    for (let i = 0; i < frames; i++) {
      const samples = Float32Array.from({length: 960}, (_, j) =>
        amplitude * Math.sin(2 * Math.PI * hz * (sample + j) / 48000))
      const pitch = yin.analyze({samples, sampleRateHz: 48000, startSample: sample})
      result = live.update({hz: pitch, confidence: yin.confidence, rms: yin.rms})
      sample += samples.length
    }
    return result
  }
  assert.equal(play(440,0.3,24).position.index,0)
  play(440,0.06,1)
  assert.equal(play(440,0.3,25).position.index,1)
  assert.equal(play(0,0,25).position.index,2)
  assert.equal(play(493.88,0.3,4).position.index,3)
})
