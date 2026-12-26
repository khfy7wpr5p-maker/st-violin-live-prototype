import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DOMParser } from '@xmldom/xmldom'
import { mount } from '../dist/screen.js'

function setup(open) {
  const doc = new DOMParser().parseFromString(readFileSync('index.html','utf8'),'text/html')
  const el = id => doc.getElementById(id)
  el('tuning').value = '440'
  el('voice').value = 'off'
  el('staff').clientWidth = 800
  el('needle').style = {}
  const app = mount(doc,open,new DOMParser())
  return {app,el}
}

test('default exercise, tuning, live readings, cue and reset', async () => {
  let stopped = false
  const {app,el} = setup(async (score, a, report) => {
    assert.equal(score.length,8)
    assert.equal(a,442)
    report({status:'tracking', position:score[1]}, {hz:291,cents:-723})
    return {status:'running',stop:async()=>{stopped=true}}
  })
  assert.equal(el('target').textContent,'Sol3')
  el('tuning').value = '442'
  el('tuning').onchange()
  el('voice').value = 'note'
  el('voice').onchange()
  await el('toggle').onclick()
  assert.equal(el('target').textContent,'Re4')
  assert.equal(el('heard').textContent,'Re4')
  assert.match(el('cue').textContent,/Pes/)
  assert.equal(el('cents').textContent,'-23')
  app.resize()
  await el('toggle').onclick()
  assert.ok(stopped)
  assert.equal(el('heard').textContent,'—')
  assert.equal(el('tuning').disabled,false)
})

test('invalid file keeps previous exercise, valid XML replaces it and can be reset', async () => {
  const {el} = setup()
  const file = el('file')
  async function select(xml, size = xml.length) {
    file.files = [{name:'örnek.musicxml',size,text:async()=>xml}]
    await file.onchange()
  }
  await select('<invalid/>')
  assert.equal(el('target').textContent,'Sol3')
  assert.ok(el('error').textContent)
  await select('',6000000)
  assert.ok(el('error').textContent)
  await select('<score-partwise><part><measure number="2"><attributes><divisions>1</divisions></attributes><note><pitch><step>C</step><alter>1</alter><octave>5</octave></pitch><duration>1</duration></note><note><rest/><duration>1</duration></note></measure></part></score-partwise>')
  assert.equal(el('target').textContent,'Do♯5')
  assert.equal(el('title').textContent,'örnek')
  el('reset').onclick()
  assert.equal(el('target').textContent,'Sol3')
})

test('denied microphone, loss and late permission leave no active session', async () => {
  const {el} = setup(async()=>({status:'denied'}))
  await el('toggle').onclick()
  assert.match(el('error').textContent,/izin/i)
  let finish
  const lost = setup(async (_s,_a,_r,end) => {
    finish = end
    return {status:'running',stop:async()=>{}}
  })
  await lost.el('toggle').onclick()
  finish()
  assert.ok(lost.el('error').textContent)
  let closed = false
  const late = setup(async()=>({status:'running',stop:async()=>{closed=true}}))
  const pending = late.el('toggle').onclick()
  late.app.stop()
  await pending
  assert.equal(closed,true)
})

test('voice warnings and out-of-range scores are explicit', async () => {
  const {el} = setup()
  el('voice').value = 'measure'
  el('voice').onchange()
  assert.match(el('warning').textContent,/kulaklık/i)
  el('voice').value = 'off'
  el('voice').onchange()
  assert.equal(el('warning').textContent,'')
  const file = el('file')
  file.files = [{name:'low.xml',size:250,text:async () => '<score-partwise><part><measure number="1"><attributes><divisions>1</divisions></attributes><note><pitch><step>C</step><octave>2</octave></pitch><duration>1</duration></note></measure></part></score-partwise>'}]
  await file.onchange()
  assert.match(el('error').textContent,/aralığı/)
  assert.equal(el('target').textContent,'Sol3')
})

test('narrow staff follows across windows, recovers backward and ignores late frames', async () => {
  let push
  const {app,el} = setup(async (score, a, report) => {
    push = i => report({position:score[i],status:'tracking'},null)
    return {status:'running',stop:async()=>{}}
  })
  el('staff').clientWidth = 300
  app.resize()
  await el('toggle').onclick()
  push(7)
  assert.match(el('staff').getAttribute('aria-label'),/hedef Sol3/)
  assert.equal(el('next').textContent,'Son konum')
  push(1)
  assert.match(el('staff').getAttribute('aria-label'),/hedef Re4/)
  assert.equal(el('counter').textContent,'2 / 8')
  await app.stop()
  push(7)
  assert.equal(el('counter').textContent,'1 / 8')
})
