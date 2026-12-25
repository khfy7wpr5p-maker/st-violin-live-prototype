import { DOMParser } from '@xmldom/xmldom'
import { parseScore } from '../dist/musicxml.js'
import { Follower } from '../dist/follow.js'

// Synthetic monophonic test pattern. The second measure is played twice.
const bars = process.argv.includes('--validation')
  ? ['EEC-', 'DGBF', 'AAGC', 'DEFF']
  : ['AAD-', 'BECG', 'FDCB', 'GAFD']
function measure(steps, i) {
  const notes = Array.from(steps, step => {
    const data = step === '-' ? '<rest/>' : '<pitch><step>' + step + '</step><octave>4</octave></pitch>'
    return '<note>' + data + '<duration>1</duration></note>'
  })
  const left = '<barline location="left"><repeat direction="forward"/></barline>'
  const right = '<barline location="right"><repeat direction="backward"/></barline>'
  return '<measure number="' + (i + 1) + '">' +
    (i ? '' : '<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>') +
    (i === 1 ? left : '') + notes.join('') + (i === 1 ? right : '') + '</measure>'
}
const xml = '<score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Test</part-name></score-part></part-list>' +
  '<part id="P1">' + bars.map(measure).join('') + '</part></score-partwise>'
const score = parseScore(xml, new DOMParser())
const reference = score.filter(e => e.midi !== null)
const normal = reference.map((_, i) => i)
const tests = {
  steady: normal,
  tempo: normal,
  wrong: normal,
  skip: normal.filter(i => i !== 12),
  backward: [...normal.slice(0, 17), ...normal.slice(11)]
}
function run(name, order) {
  const follower = new Follower(score)
  let ms = 0
  return order.map((index, i) => {
    const event = reference[index]
    const period = name === 'tempo' ? [500, 400, 650][Math.floor(i / 7)] : 500
    if (i > 0) ms += period
    if (index === 3) {
      follower.silence(ms)
      ms += period
    }
    const midi = name === 'wrong' && i === 12 ? 68 : event.midi
    const result = follower.onset(midi, ms)
    const accepted = result.status === 'tracking' || result.status === 'recovered'
    return { ms, midi, expected: event.index, actual: accepted ? result.position.index : null,
      status: result.status, recoveryMs: result.recoveryMs, bpm: result.bpm }
  })
}
const cases = Object.entries(tests).map(([name, order]) => ({name, events: run(name, order)}))
console.log(JSON.stringify({reference, cases}))
