// The site's printed-dot texture, for 2D canvases. The same 4×4 Bayer pattern is used by the CSS masks
// (.dither-25/50/75 in globals.css) and the WebGL cluster (components/fx/DitherCubes.jsx), so every dot lines up in style.

export const DOT = 3; // CSS px per dot

// Bayer 4×4 thresholds in (0, 1)
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

// Theme tokens are plain #rrggbb (see globals.css)
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

// The four ink levels: none, faint, signal amber, deep (towards the text colour). `paper` is true in the light theme.
export function inkLevels() {
    const css = getComputedStyle(document.documentElement);
    const [bg, signal, fg] = ['--background', '--signal', '--foreground'].map((v) => rgb(css.getPropertyValue(v).trim()));
    return { levels: [null, mix(bg, signal, 0.45), signal, mix(signal, fg, 0.55)], paper: document.documentElement.dataset.theme !== 'dark' };
}

// Paints `valueAt(x, y, w, h)` (ink amount 0..1, per dot) as dithered dots, filling the canvas's CSS box
export function paintDots(canvas, valueAt, { dot = DOT, ink = inkLevels() } = {}) {
    const w = Math.max(1, Math.round(canvas.clientWidth / dot));
    const h = Math.max(1, Math.round(canvas.clientHeight / dot));
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const level = Math.min(3, Math.floor(valueAt(x, y, w, h) * 3 + BAYER[(y & 3) * 4 + (x & 3)]));
            if (level <= 0) continue;
            const i = (y * w + x) * 4;
            image.data.set(ink.levels[level], i);
            image.data[i + 3] = 255;
        }
    }
    ctx.putImageData(image, 0, 0);
}

// Smooth value noise in 0..1, for organic edges
const hash = (x, y) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
};
export function noise(x, y) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const u = (x - xi) ** 2 * (3 - 2 * (x - xi));
    const v = (y - yi) ** 2 * (3 - 2 * (y - yi));
    const a = hash(xi, yi);
    const b = hash(xi + 1, yi);
    const c = hash(xi, yi + 1);
    const d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
