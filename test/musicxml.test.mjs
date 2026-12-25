import test from 'node:test'
import assert from 'node:assert/strict'
import { DOMParser } from '@xmldom/xmldom'
import { parseScore } from '../dist/musicxml.js'

const read = body => parseScore('<score-partwise><part id="V">' + body + '</part></score-partwise>', new DOMParser())
const attributes = '<attributes><divisions>2</divisions><time><beats>9</beats><beat-type>8</beat-type></time></attributes>'
const pitch = '<pitch><step>F</step><alter>1</alter><octave>4</octave></pitch>'
const note = (body = pitch) => '<note>' + body + '<duration>1</duration></note>'
const measure = body => '<measure number="1">' + attributes + body + '</measure>'

test('written beats, rests, accidental and two visits to the repeat', () => {
  const events = read(measure(note()) + '<measure number="2"><barline location="left"><repeat direction="forward"/></barline>' +
    note('<rest/>') + note() + '<barline><repeat direction="backward"/></barline></measure>')
  assert.deepEqual(events.map(e => [e.index, e.measure, e.beat, e.midi, e.quarter]), [
    [0,'1',1,66,0], [1,'2',1,null,0.5], [2,'2',2,66,1], [3,'2',1,null,1.5], [4,'2',2,66,2]
  ])
})

test('a tied duration spans measures without a second attack', () => {
  const events = read(measure(note(pitch + '<tie type="start"/>')) +
    '<measure number="2">' + note(pitch + '<tie type="stop"/>') + note() + '</measure>')
  assert.equal(events.length, 2)
  assert.equal(events[0].duration, 1)
  assert.equal(events[1].quarter, 1)
  assert.equal(events[1].beat, 2)
})

test('incompatible scores stop explicitly', () => {
  for (const body of ['<backup/>', '<forward/>', '<ending/>', '<transpose/>', note('<chord/>' + pitch),
    note('<grace/>' + pitch), note('<rest/>'), note('<pitch/>'), note(pitch + '<tie type="stop"/>'),
    note(pitch + '<tie type="start"/>'), note(pitch.replace('F','X')), note(pitch.replace('1','0.5'))]) {
    assert.throws(() => read(measure(body)))
  }
  assert.throws(() => read('<measure number="1">' + note() + '</measure>'))
  assert.throws(() => read(measure(note()) + '</part><part>'))
  assert.throws(() => parseScore('<!DOCTYPE a [<!ENTITY e "x">]><a/>', new DOMParser()))
  assert.throws(() => parseScore('<score-timewise/>', new DOMParser()))
  assert.throws(() => read(measure(note()).replace('<duration>1', '<duration>0')))
})
