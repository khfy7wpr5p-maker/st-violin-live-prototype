function requireScore(valid) {
    if (!valid)
        throw new RangeError('Invalid or unsupported monophonic MusicXML');
}
function tags(element, name) {
    return Array.from(element.getElementsByTagName(name));
}
function value(element, name) {
    return tags(element, name)[0]?.textContent?.trim();
}
function positive(raw) {
    const number = Number(raw);
    requireScore(Number.isSafeInteger(number) && number > 0);
    return number;
}
const steps = new Map(Object.entries({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }));
function pitch(note) {
    const pitches = tags(note, 'pitch');
    const rests = tags(note, 'rest');
    requireScore(pitches.length + rests.length === 1);
    if (rests.length)
        return null;
    const p = pitches[0];
    const step = steps.get(value(p, 'step') ?? '');
    const octave = Number(value(p, 'octave') || Number.NaN);
    const alter = Number(value(p, 'alter') ?? 0);
    requireScore(step !== undefined && Number.isInteger(octave) && Number.isInteger(alter));
    const midi = (octave + 1) * 12 + step + alter;
    requireScore(midi >= 0 && midi <= 127);
    return midi;
}
class Part {
    divisions = 0;
    unit = 4;
    written = [];
    repeatFrom = -1;
    addNote(note, measure, offset) {
        requireScore(this.divisions > 0);
        const duration = positive(value(note, 'duration')) / this.divisions;
        const ties = tags(note, 'tie').map(t => t.getAttribute('type'));
        const midi = pitch(note);
        requireScore(!ties.length || midi !== null);
        this.written.push({ measure, beat: 1 + offset * this.unit / 4, midi, duration,
            start: ties.includes('start'), stop: ties.includes('stop') });
        return duration;
    }
    repeat(bar) {
        const marks = tags(bar, 'repeat');
        requireScore(marks.length <= 1);
        if (!marks.length)
            return;
        const mark = marks[0];
        if (mark.getAttribute('direction') === 'forward') {
            requireScore(this.repeatFrom < 0 && bar.getAttribute('location') === 'left');
            this.repeatFrom = this.written.length;
            return;
        }
        requireScore(mark.getAttribute('direction') === 'backward' && bar.getAttribute('location') !== 'left');
        const times = positive(mark.getAttribute('times') ?? '2');
        const sequence = this.written.slice(Math.max(0, this.repeatFrom));
        requireScore(sequence.length && times <= 16 && this.written.length + sequence.length * (times - 1) <= 50000);
        for (let i = 1; i < times; i++) {
            for (const event of sequence)
                this.written.push(event);
        }
        this.repeatFrom = -1;
    }
    read(measure) {
        const number = measure.getAttribute('number');
        requireScore(number);
        let offset = 0;
        for (const node of Array.from(measure.childNodes)) {
            if (node.nodeType !== 1)
                continue;
            const child = node;
            if (child.tagName === 'attributes') {
                if (tags(child, 'divisions').length)
                    this.divisions = positive(value(child, 'divisions'));
                if (tags(child, 'time').length) {
                    requireScore(offset === 0 && tags(child, 'beat-type').length === 1);
                    this.unit = positive(value(child, 'beat-type'));
                }
            }
            if (child.tagName === 'note')
                offset += this.addNote(child, number, offset);
            if (child.tagName === 'barline')
                this.repeat(child);
        }
        requireScore(offset > 0);
    }
    finish() {
        requireScore(this.repeatFrom < 0 && this.written.some(e => e.midi !== null));
        const events = [];
        let quarter = 0;
        let tied = false;
        for (const { start, stop, ...event } of this.written) {
            requireScore(stop === tied);
            if (stop) {
                const previous = events.at(-1);
                requireScore(previous.midi === event.midi);
                previous.duration += event.duration;
            }
            else {
                events.push({ ...event, index: events.length, quarter });
            }
            quarter += event.duration;
            tied = start;
        }
        requireScore(!tied);
        return events;
    }
}
export function parseScore(xml, parser = new DOMParser()) {
    requireScore(xml.length <= 5000000 && !/<!ENTITY|<!DOCTYPE[^>]*\[/i.test(xml));
    const root = parser.parseFromString(xml, 'application/xml').documentElement;
    requireScore(root.tagName === 'score-partwise' && tags(root, 'part').length === 1);
    const unsupported = ['parsererror', 'chord', 'backup', 'forward', 'grace', 'transpose', 'ending', 'measure-repeat'];
    for (const tag of unsupported)
        requireScore(!tags(root, tag).length);
    const part = new Part();
    for (const measure of tags(tags(root, 'part')[0], 'measure'))
        part.read(measure);
    return part.finish();
}
