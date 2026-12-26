import { targetHz } from './intonation.js';
export const exercise = [55, 62, 69, 76, 76, 69, 62, 55].map((midi, index) => ({
    midi, index, beat: 1 + index % 4, measure: String(1 + Math.floor(index / 4)), quarter: index, duration: 1
}));
const names = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
export function nameOf(midi) {
    return midi === null ? 'Sus' : names[midi % 12] + (Math.floor(midi / 12) - 1);
}
export function signed(value) {
    return value > 0 ? '+' + value : String(value);
}
function direction(cents) {
    if (cents === null)
        return 'Ölçüm yok';
    if (Math.abs(cents) <= 5)
        return 'Merkezde';
    return cents < 0 ? 'Pes' : 'Tiz';
}
export function describe(score, location, reading, a4) {
    let index = location.position?.index ?? 0;
    if (location.status === 'uncertain' && reading) {
        const from = location.position ? index + 1 : 0;
        let next = from;
        while (score[next]?.midi === null)
            next++;
        if (next < score.length)
            index = next;
    }
    const event = score[index];
    const target = nameOf(event.midi);
    const trusted = location.status !== 'lost' && reading !== null;
    const cents = trusted && event.midi !== null ? Math.round(reading.cents - (event.midi - 69) * 100) : null;
    const heard = reading ? nameOf(69 + Math.round(12 * Math.log2(reading.hz / a4))) : '—';
    return { index, event, target, heard, cents, direction: direction(cents), status: location.status,
        targetHz: event.midi === null ? null : targetHz(event.midi, a4), hz: reading?.hz ?? null };
}
export class Cue {
    key = '';
    last = -Infinity;
    message(mode, v, now) {
        if (mode === 'off' || v.cents === null || v.status === 'uncertain')
            return '';
        const bar = 'Ölçü ' + v.event.measure;
        const key = mode === 'measure' ? bar : 'note-' + v.index;
        if (key === this.key || now - this.last < 1500)
            return '';
        this.last = now;
        this.key = key;
        if (mode === 'measure')
            return bar;
        return [bar, 'vuruş ' + v.event.beat.toLocaleString('tr-TR'), 'hedef ' + v.target.replace('♯', ' diyez '), v.direction, Math.abs(v.cents) + ' cent'].join(', ');
    }
}
