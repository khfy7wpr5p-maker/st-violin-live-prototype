import { startPractice } from './mic.js';
import { parseScore } from './musicxml.js';
import { Cue, exercise, describe, nameOf, signed } from './practice.js';
import { staff } from './staff.js';
const errors = {
    denied: 'Mikrofon izni verilmedi. Tarayıcının site ayarlarından izin verip tekrar deneyin.',
    unavailable: 'Mikrofon açılamadı. Cihazı ve mikrofon bağlantısını kontrol edin.',
    unsupported: 'Bu ekran için HTTPS veya localhost üzerinden mikrofon destekli bir tarayıcı kullanın.'
};
const states = { waiting: 'İlk notayı çalın', tracking: 'Takipte', recovered: 'Konum bulundu',
    rest: 'Sus', lost: 'Konum aranıyor', uncertain: 'Ses bekleniyor' };
function frequency(hz) {
    return hz === null ? '—' : hz.toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' Hz';
}
function elements(doc) {
    const get = (id) => doc.getElementById(id);
    const set = (id, text) => {
        const node = get(id);
        if (node.textContent !== text)
            node.textContent = text;
    };
    return { get, set, tuning: get('tuning'), voice: get('voice'),
        file: get('file'), toggle: get('toggle'),
        reset: get('reset') };
}
function metrics(ui, view) {
    const { set, get } = ui;
    set('target', view.target);
    set('expected', frequency(view.targetHz));
    set('heard', view.heard);
    set('frequency', frequency(view.hz));
    set('direction', view.direction);
    set('cents', view.cents === null ? '—' : signed(view.cents));
    const needle = get('needle');
    needle.hidden = view.cents === null;
    needle.style.left = Math.min(100, Math.max(0, 50 + (view.cents ?? 0))) + '%';
}
function state(view) {
    if (view.status === 'uncertain' && view.hz !== null)
        return 'Nota eşleşmedi';
    if (view.status === 'tracking' && view.hz === null)
        return 'Ses bekleniyor';
    return states[view.status];
}
export function mount(doc, open = startPractice, parser = new DOMParser()) {
    const ui = elements(doc);
    const { get, set, file, reset, toggle, tuning, voice } = ui;
    let score = exercise;
    let cursor = -1;
    let cue = new Cue();
    let controller;
    let close;
    const reference = () => Number(tuning.value);
    const resize = () => staff(get('staff'), score, cursor);
    function display(v) {
        if (cursor !== v.index) {
            cursor = v.index;
            resize();
            const next = score[cursor + 1];
            set('position', 'Ölçü ' + v.event.measure + ' · Vuruş ' + v.event.beat.toLocaleString('tr-TR'));
            set('counter', (cursor + 1) + ' / ' + score.length);
            set('next', next ? 'Sıradaki ' + nameOf(next.midi) : 'Son konum');
        }
        metrics(ui, v);
        set('state', controller ? state(v) : 'Başlamaya hazır');
        const message = cue.message(voice.value, v, performance.now());
        if (message)
            set('cue', message);
    }
    function initial() {
        cursor = -1;
        cue = new Cue();
        set('cue', '');
        display(describe(score, { position: null, status: 'waiting', bpm: 120, recoveryMs: null }, null, reference()));
    }
    function lock(locked) {
        for (const control of [tuning, file, reset])
            control.disabled = locked;
    }
    function idle(message = '') {
        controller?.abort();
        controller = undefined;
        close = undefined;
        lock(false);
        doc.documentElement.className = '';
        set('action', 'Mikrofonu başlat');
        set('status', 'Mikrofon kapalı');
        set('error', message);
        initial();
    }
    async function stop() {
        const finish = close;
        idle();
        await finish?.();
    }
    async function start() {
        const session = new AbortController();
        controller = session;
        lock(true);
        set('error', '');
        set('state', 'İlk notayı çalın');
        set('action', 'İptal et');
        set('status', 'İzin bekleniyor');
        const result = await open(score, reference(), (location, reading) => {
            if (!session.signal.aborted)
                display(describe(score, location, reading, reference()));
        }, () => {
            if (!session.signal.aborted)
                idle('Ses bağlantısı kesildi. Mikrofonu yeniden başlatın.');
        }, session.signal);
        if (session.signal.aborted) {
            if (result.status === 'running')
                await result.stop();
            return;
        }
        if (result.status !== 'running')
            return idle(errors[result.status]);
        close = result.stop;
        doc.documentElement.className = 'live';
        set('action', 'Durdur');
        set('status', 'Mikrofon açık');
    }
    function load(events, title) {
        score = events;
        reset.hidden = score === exercise;
        set('title', title);
        set('error', '');
        initial();
    }
    file.onchange = async () => {
        const selected = file.files?.[0];
        if (!selected)
            return;
        file.value = '';
        toggle.disabled = true;
        lock(true);
        try {
            if (selected.size > 5000000)
                throw new RangeError('File too large');
            const events = parseScore(await selected.text(), parser);
            if (events.some(e => e.midi !== null && (e.midi < 51 || e.midi > 86))) {
                set('error', 'Dosya algılama aralığı dışındaki notalar içeriyor. Re diyez 3 ile Re6 arasında bir çalışma seçin.');
                return;
            }
            load(events, selected.name.replace(/\.(musicxml|xml)$/i, '') || 'Çalışma');
        }
        catch {
            set('error', 'Dosya açılamadı. En fazla 5 MB, tek sesli ve sıkıştırılmamış MusicXML seçin.');
        }
        finally {
            toggle.disabled = false;
            lock(false);
        }
    };
    toggle.onclick = () => controller ? stop() : start();
    reset.onclick = () => load(exercise, 'Açık teller');
    tuning.onchange = initial;
    voice.value = 'off';
    voice.onchange = () => {
        cue = new Cue();
        set('cue', '');
        set('warning', voice.value === 'off' ? '' :
            'Kulaklık kullanın. Ekran okuyucunun sesi mikrofona ulaşırsa imleç yanlış ilerleyebilir.');
    };
    toggle.disabled = false;
    initial();
    return { stop, resize };
}
if (typeof document !== 'undefined') {
    const app = mount(document);
    window.addEventListener('resize', app.resize);
    window.addEventListener('pagehide', app.stop);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden)
            void app.stop();
    });
}
