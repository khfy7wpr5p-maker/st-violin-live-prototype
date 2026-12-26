import test from 'node:test'
import assert from 'node:assert/strict'
import { describe, nameOf, Cue, exercise } from '../dist/practice.js'
import { LiveFollower } from '../dist/follow.js'

test('pitch names, signed cent error and untrusted input', () => {
  assert.equal(nameOf(61), 'Do♯4')
  assert.equal(nameOf(null), 'Sus')
  const live = new LiveFollower(exercise,442)
  const hz = 442 * 2 ** ((55 - 69 + 0.15) / 12)
  let location
  for (let i = 0; i < 4; i++) location = live.update({hz, rms:0.2, confidence:1})
  const view = describe(exercise, location, live.reading, 442)
  assert.equal(view.heard,'Sol3')
  assert.equal(view.cents,15)
  assert.equal(view.direction,'Tiz')
  location = live.update(null)
  assert.equal(describe(exercise,location,live.reading,442).cents,null)
})

test('wrong pitch compares to expected note, lost tracking suppresses advice', () => {
  const reading = { hz:440, cents:0, event:'onset', vibrato:false }
  const loc = {position:exercise[0], status:'uncertain'}
  const v = describe(exercise,loc,reading,440)
  assert.equal(v.target,'Re4')
  assert.equal(v.cents,700)
  assert.equal(describe(exercise,{...loc,status:'lost'},reading,440).cents,null)
  const rest = [{...exercise[0],midi:null}]
  assert.equal(describe(rest,{position:rest[0],status:'rest'},null,440).target,'Sus')
})

test('announcements are optional, deduplicated and rate limited', () => {
  const cue = new Cue()
  const location = {position:exercise[0], status:'tracking'}
  const v = describe(exercise,location,{hz:196,cents:-1400},440)
  assert.equal(cue.message('off',v,0),'')
  assert.match(cue.message('measure',v,10),/Ölçü 1/)
  assert.equal(cue.message('measure',v,2500),'')
  assert.match(cue.message('note',v,3000),/Sol3/)
  assert.equal(cue.message('note',{...v,index:1},3200),'')
  assert.equal(cue.message('note',{...v,cents:null},6000),'')
})
