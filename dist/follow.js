import { Intonation } from './intonation.js';
/** quarter, duration and tempo use quarter notes, beat uses the written denominator. */
export class Follower {
    score;
    notes;
    byPitch = new Map();
    cursor = -1;
    note = -1;
    lastAttack = 0;
    lastTime = -1;
    period = 500;
    candidates = [];
    lostAt = null;
    status = 'waiting';
    constructor(score) {
        this.score = score;
        this.notes = score.filter(e => e.midi !== null);
        if (!this.notes.length)
            throw new RangeError('No pitched events');
        this.notes.forEach((event, i) => {
            const pitch = event.midi;
            const indices = this.byPitch.get(pitch) ?? [];
            indices.push(i);
            this.byPitch.set(pitch, indices);
        });
    }
    current(status = this.status, recoveryMs = null) {
        return { status, position: this.score[this.cursor] ?? null, bpm: 60000 / this.period, recoveryMs };
    }
    clock(ms) {
        if (!Number.isFinite(ms) || ms < 0 || ms < this.lastTime)
            throw new RangeError('Invalid timestamp');
        this.lastTime = ms;
    }
    silence(ms) {
        this.clock(ms);
        if (this.lostAt !== null)
            return this.current();
        const origin = this.notes[this.note]?.quarter ?? 0;
        const quarter = origin + (ms - this.lastAttack) / this.period;
        let next = this.score[this.cursor + 1];
        while (next?.midi === null && next.quarter <= quarter + 1e-8) {
            this.cursor++;
            this.status = 'rest';
            next = this.score[this.cursor + 1];
        }
        return this.current();
    }
    accept(index, ms, jumped) {
        const target = this.notes[index];
        const previous = this.notes[this.note];
        if (previous && !jumped) {
            const elapsed = (ms - this.lastAttack) / (target.quarter - previous.quarter);
            if (elapsed >= 200 && elapsed <= 2000)
                this.period += (elapsed - this.period) * 0.5;
        }
        const recovery = this.lostAt === null ? null : ms - this.lostAt;
        this.status = recovery === null ? 'tracking' : 'recovered';
        this.note = index;
        this.cursor = target.index;
        this.lastAttack = ms;
        this.lostAt = null;
        this.candidates = [];
        return this.current(this.status, recovery);
    }
    substitution(midi, ms) {
        if (this.status !== 'uncertain' || this.candidates.length || this.lostAt === null)
            return false;
        const prior = this.notes[this.note];
        const missed = this.notes[this.note + 1];
        const next = this.notes[this.note + 2];
        if (!prior || !missed || next?.midi !== midi)
            return false;
        const first = (missed.quarter - prior.quarter) * this.period;
        const second = (next.quarter - missed.quarter) * this.period;
        return Math.abs(this.lostAt - this.lastAttack - first) <= first * 0.3 &&
            Math.abs(ms - this.lostAt - second) <= second * 0.3;
    }
    onset(midi, ms) {
        if (!Number.isInteger(midi) || midi < 0 || midi > 127)
            throw new RangeError('Invalid pitch');
        this.clock(ms);
        if (this.notes[this.note + 1]?.midi === midi)
            return this.accept(this.note + 1, ms, false);
        if (this.substitution(midi, ms))
            return this.accept(this.note + 2, ms, true);
        // A single surprising pitch never moves the cursor. Require a unique continuation.
        const matches = this.candidates.map(i => i + 1).filter(i => this.notes[i]?.midi === midi);
        if (matches.length === 1 && this.notes[matches[0] - 1]?.midi !== midi) {
            return this.accept(matches[0], ms, true);
        }
        this.status = this.lostAt === null ? 'uncertain' : 'lost';
        this.lostAt ??= ms;
        this.candidates = matches.length ? matches : this.byPitch.get(midi) ?? [];
        return this.current();
    }
}
/** Supply one observation per 20 ms. A missing input is not a written rest. */
export class LiveFollower {
    latest = null;
    get reading() { return this.latest; }
    tracker;
    follower;
    ms = 0;
    interrupted = false;
    constructor(score, a4 = 440) {
        this.tracker = new Intonation(69, a4);
        this.follower = new Follower(score);
    }
    update(frame) {
        const at = this.ms;
        this.ms += 20;
        const reading = this.tracker.update(frame);
        this.latest = reading;
        if (frame?.hz === null && frame.rms >= 0 && frame.rms < 0.0032) {
            this.interrupted = false;
            return this.follower.silence(at);
        }
        if (!reading) {
            if (!frame || frame.confidence < 0.92 || frame.hz === null)
                this.interrupted = true;
            return this.follower.current('uncertain');
        }
        if (!reading.event)
            return this.follower.current();
        const midi = 69 + Math.round(reading.cents / 100);
        const resumed = this.interrupted && this.follower.current().position?.midi === midi;
        this.interrupted = false;
        // The intonation detector confirms onset and legato on the third 20 ms frame.
        const onset = reading.event === 'rebow' ? at : at - 40;
        return resumed ? this.follower.current() : this.follower.onset(midi, onset);
    }
}
