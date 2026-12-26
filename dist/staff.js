import { nameOf } from './practice.js';
const ink = '#153e39';
const green = '#006952';
const steps = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
function shape(parent, tag, attrs) {
    const node = parent.ownerDocument.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs))
        node.setAttribute(key, String(value));
    parent.appendChild(node);
    return node;
}
function note(svg, midi, x, color) {
    const step = (Math.floor(midi / 12) - 5) * 7 + steps[midi % 12] - 2;
    const y = 101 - 6 * step;
    for (let i = -2; i >= step; i -= 2)
        ledger(svg, x, 101 - i * 6);
    for (let i = 10; i <= step; i += 2)
        ledger(svg, x, 101 - i * 6);
    if (nameOf(midi).includes('♯')) {
        shape(svg, 'text', { x: x - 24, y: y + 7, fill: color, 'font-size': 21 }).textContent = '♯';
    }
    const side = step >= 4 ? -1 : 1;
    const stem = x + 6.5 * side;
    shape(svg, 'line', { x1: stem, x2: stem, y1: y, y2: y - 34 * side, stroke: color, 'stroke-width': 1.9 });
    shape(svg, 'ellipse', { cx: x, cy: y, rx: 8, ry: 5.6, fill: color, transform: 'rotate(-24 ' + x + ' ' + y + ')' });
}
function ledger(svg, x, y) {
    shape(svg, 'line', { x1: x - 13, x2: x + 13, y1: y, y2: y, stroke: ink });
}
/** Pitch guide. Equal spacing is intentional. It does not encode duration. */
export function staff(host, score, index) {
    const width = Math.max(280, Math.min(host.clientWidth, 1000));
    const count = Math.min(10, Math.floor((width - 62) / 62));
    const start = Math.floor(index / count) * count;
    const visible = score.slice(start, start + count);
    const stride = (width - 62) / Math.max(visible.length, Math.min(4, count));
    const center = (i) => 56 + (i + 0.5) * stride;
    host.textContent = '';
    host.setAttribute('aria-label', 'Nota sırası, ' + visible.map(e => (e.index === index ? 'hedef ' : '') + nameOf(e.midi).replace('♯', ' diyez ')).join(', '));
    const svg = shape(host, 'svg', { viewBox: '0 0 ' + width + ' 182', 'aria-hidden': 'true' });
    const x = center(index - start);
    const size = Math.min(76, stride - 8);
    shape(svg, 'rect', { x: x - size / 2, y: 7, width: size, height: 169, rx: 12, fill: '#d5f1d7' });
    shape(svg, 'path', { d: 'M' + (x - 6) + ' 13h12l-6 8Z', fill: green });
    for (let y = 53; y <= 101; y += 12) {
        shape(svg, 'line', { x1: 0, x2: width, y1: y, y2: y, stroke: '#7e928a' });
    }
    shape(svg, 'path', { d: 'M32 99 C10 96 20 65 40 78 C58 91 39 114 19 99 C-8 75 59 59 34 27 C16 47 50 120 32 126 Q19 130 19 118',
        fill: 'none', stroke: ink, 'stroke-width': 3.6, 'stroke-linecap': 'round' });
    shape(svg, 'circle', { cx: 20, cy: 117, r: 4.6, fill: ink });
    visible.forEach((e, i) => {
        const px = center(i);
        const color = e.index === index ? green : ink;
        if (i && (e.measure !== visible[i - 1].measure || e.beat === 1)) {
            shape(svg, 'path', { d: 'M' + (px - stride / 2) + ' 53v48', stroke: ink, 'stroke-width': 1.5 });
        }
        if (e.midi === null)
            shape(svg, 'rect', { x: px - 7, y: 77, width: 14, height: 6, fill: color });
        else
            note(svg, e.midi, px, color);
        shape(svg, 'text', { x: px, y: 165, 'text-anchor': 'middle', fill: color, 'font-size': 14,
            'font-weight': e.index === index ? 750 : 500 }).textContent = nameOf(e.midi);
    });
}
