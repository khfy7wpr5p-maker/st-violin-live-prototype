/** One 20 ms window. Confidence is a periodicity score, not a probability. */
export interface Observation {
  hz: number | null
  rms: number
  confidence: number
}

export interface Reading {
  hz: number
  cents: number
  vibrato: boolean
  event: 'onset' | 'legato' | 'rebow' | null
}

export function targetHz(midi: number, a4 = 440): number {
  if (!Number.isInteger(midi) || midi < 0 || midi > 127 || !Number.isFinite(a4) || a4 <= 0) {
    throw new RangeError('Invalid target or tuning')
  }
  return a4 * 2 ** ((midi - 69) / 12)
}

function midpoint(values: number[]) {
  return (Math.min(...values) + Math.max(...values)) / 2
}

// Count alternating excursions across a dead band over the last 500 ms.
function oscillating(values: number[]): boolean {
  if (values.length < 20) return false
  const center = midpoint(values)
  let previous = 0
  let changes = 0
  for (const value of values) {
    const offset = value - center
    if (Math.abs(offset) < 12) continue
    const sign = Math.sign(offset)
    if (previous && sign !== previous) changes++
    previous = sign
  }
  return changes >= 3 && changes <= 9
}

class BowEnvelope {
  private level = 0
  private dip = 0
  private age = 0

  update(rms: number): boolean {
    this.age++
    if (rms < this.level * 0.67) {
      this.dip++
      return false
    }
    const recovered = this.age >= 6 && this.dip > 0 && this.dip <= 4 && rms >= this.level * 0.84
    this.dip = 0
    if (recovered) this.age = 0
    this.level = rms
    return recovered
  }
}

function trusted(frame: Observation): frame is Observation & { hz: number } {
  return frame.hz !== null && frame.hz >= 150 && frame.hz <= 1200 &&
    frame.confidence >= 0.92 && frame.confidence <= 1 &&
    Number.isFinite(frame.rms) && frame.rms > 0
}

export class Intonation {
  private readonly target: number
  private readonly history: number[] = []
  private readonly pending: number[] = []
  private bow = new BowEnvelope()
  private silence = 0

  constructor(midi: number, a4 = 440) {
    this.target = targetHz(midi, a4)
  }

  private reset() {
    this.history.length = 0
    this.pending.length = 0
    this.silence = 0
    this.bow = new BowEnvelope()
  }

  private transition(cents: number): Reading['event'] {
    const starting = !this.history.length
    const delta = starting ? 0 : cents - midpoint(this.history.slice(-10))
    if (!starting && Math.abs(delta) < 70) {
      this.pending.length = 0
      return null
    }
    if (this.pending.length && Math.abs(this.pending.at(-1)! - cents) > 45) {
      this.pending.length = 0
    }
    this.pending.push(cents)
    if (this.pending.length < 3) return null
    const event = starting || this.silence ? 'onset' : 'legato'
    this.history.length = 0
    this.history.push(...this.pending.slice(0, -1))
    this.pending.length = 0
    this.bow = new BowEnvelope()
    return event
  }

  update(frame: Observation | null): Reading | null {
    if (frame?.hz === null && frame.rms >= 0 && frame.rms < 0.0032) {
      this.pending.length = 0
      this.bow.update(0)
      if (++this.silence > 4) this.reset()
      return null
    }
    if (!frame || !trusted(frame)) {
      this.reset()
      return null
    }
    const cents = 1200 * Math.log2(frame.hz / this.target)
    let event = this.transition(cents)
    if (this.pending.length) return null
    if (this.bow.update(frame.rms)) event = 'rebow'
    this.silence = 0
    if (event === 'rebow') this.history.length = 0
    this.history.push(cents)
    if (this.history.length > 25) this.history.shift()
    const vibrato = oscillating(this.history)
    return { hz: frame.hz, cents: vibrato ? midpoint(this.history) : cents, vibrato, event }
  }
}
