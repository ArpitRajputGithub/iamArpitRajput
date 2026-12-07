'use client';

import { useEffect, useRef } from 'react';
import { useReducedMotion, useScroll } from 'motion/react';

// A 3×3 cluster of nodes on a base plate, each rising and falling with its own load like pods under traffic.
// It scales out as the visitor scrolls past: 1 node, then 3, then all 9 rise out of the plate. `solo` draws one
// lone node with no plate (the 404 page).
// Drawn on the GPU (plain WebGL, no library) at a third of the screen resolution, then shaded with ordered
// (Bayer 4×4) dithering into four ink levels from the theme's colours, so it reads as chunky printed dots
// (bright ink on black in dark theme, ink-for-shadow on paper in light theme).
// It turns as the visitor scrolls, runs only while on screen, and is a single still frame (all 9 nodes) with reduced motion.

const DOT = 3; // CSS px per dither dot

const VERT = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }';

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform float uTime, uTurn, uPaper, uGrow, uSolo, uZoom;
uniform vec3 uBg, uSignal, uFg;

mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }

float scene(vec3 p) {
    float d = uSolo > 0.5 ? 1e3 : box(p - vec3(0.0, -1.15, 0.0), vec3(1.95, 0.06, 1.95), 0.03); // base plate
    for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) {
        vec2 c = vec2(float(i), float(j)) - 1.0;
        // Scale-out order: the centre node first, then its row (3 nodes), then the rest (9)
        float at = c == vec2(0.0) ? 0.0 : c.y == 0.0 ? 0.33 : 0.66;
        float s = uSolo > 0.5 ? (c == vec2(0.0) ? 1.0 : 0.0) : smoothstep(at, at + 0.2, uGrow);
        float load = 0.5 * sin(uTime * 1.3 + c.x * 1.7 + c.y * 2.3);
        vec3 centre = vec3(c.x * 1.2, mix(-1.15, load, s), c.y * 1.2); // new nodes rise out of the plate
        d = min(d, s < 0.02 ? 1e3 : box(p - centre, vec3(0.45 * s), 0.07 * s));
    }
    return d;
}

// Camera space -> world: tilt down to look at the cluster from above, then turn it
vec3 toWorld(vec3 p) {
    p.yz *= rot(0.62);
    p.xz *= rot(uTurn);
    return p;
}
float map(vec3 p) { return scene(toWorld(p)); }

// Bayer threshold in [0, 1) for this dot
float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }

void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
    vec3 ro = vec3(uv * uZoom, -10.0); // orthographic: parallel rays, like an isometric drawing
    vec3 rd = vec3(0.0, 0.0, 1.0);
    float t = 0.0, d = 1.0;
    for (int k = 0; k < 72; k++) {
        d = map(ro + rd * t);
        if (d < 0.002 || t > 20.0) break;
        t += d;
    }
    if (d > 0.01) { gl_FragColor = vec4(0.0); return; } // empty space shows the page behind

    vec3 p = ro + rd * t;
    vec2 e = vec2(0.002, 0.0);
    vec3 n = normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx)));
    float light = 0.16 + 0.84 * max(dot(n, normalize(vec3(-0.55, 0.8, -0.45))), 0.0);
    if (toWorld(p).y < -1.05) light *= 0.55; // the base plate stays darker than the nodes on it

    // Dark theme: light is bright ink on black. Light theme (paper): shadows carry the ink, lit faces keep a few dots.
    float v = mix(light, 0.22 + 0.78 * (1.0 - light), uPaper);
    float level = clamp(floor(v * 3.0 + bayer4(gl_FragCoord.xy)), 0.0, 3.0);
    vec3 ink = level < 1.5 ? mix(uBg, uSignal, 0.45) : level < 2.5 ? uSignal : mix(uSignal, uFg, 0.55);
    float a = level < 0.5 ? 0.0 : 1.0; // the darkest level is no ink at all
    gl_FragColor = vec4(ink * a, a);
}`;

// Theme tokens are plain #rrggbb (see globals.css)
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

function program(gl) {
    const prog = gl.createProgram();
    for (const [type, src] of [
        [gl.VERTEX_SHADER, VERT],
        [gl.FRAGMENT_SHADER, FRAG],
    ]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, src);
        gl.compileShader(shader);
        gl.attachShader(prog, shader);
    }
    gl.linkProgram(prog);
    return gl.getProgramParameter(prog, gl.LINK_STATUS) ? prog : null;
}

export default function DitherCubes({ solo = false, className = '' }) {
    const ref = useRef(null);
    const still = useReducedMotion();
    // 0 as the canvas enters at the bottom of the screen, 1 once it is well into view
    const { scrollYProgress: progress } = useScroll({ target: ref, offset: ['start end', 'end 0.6'] });

    useEffect(() => {
        const canvas = ref.current;
        const gl = canvas.getContext('webgl', { antialias: false });
        const prog = gl && program(gl);
        if (!prog) {
            canvas.hidden = true; // no WebGL: the section simply has no picture
            return;
        }
        gl.useProgram(prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); // one triangle covers the screen
        const position = gl.getAttribLocation(prog, 'p');
        gl.enableVertexAttribArray(position);
        gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
        const u = Object.fromEntries(['uRes', 'uTime', 'uTurn', 'uPaper', 'uGrow', 'uSolo', 'uZoom', 'uBg', 'uSignal', 'uFg'].map((n) => [n, gl.getUniformLocation(prog, n)]));

        const readColors = () => {
            const css = getComputedStyle(document.documentElement);
            gl.uniform3fv(u.uBg, rgb(css.getPropertyValue('--background').trim()));
            gl.uniform3fv(u.uSignal, rgb(css.getPropertyValue('--signal').trim()));
            gl.uniform3fv(u.uFg, rgb(css.getPropertyValue('--foreground').trim()));
            gl.uniform1f(u.uPaper, document.documentElement.dataset.theme === 'dark' ? 0 : 1);
        };
        const resize = () => {
            canvas.width = Math.max(1, Math.round(canvas.clientWidth / DOT));
            canvas.height = Math.max(1, Math.round(canvas.clientHeight / DOT));
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.uniform2f(u.uRes, canvas.width, canvas.height);
        };
        gl.uniform1f(u.uSolo, solo ? 1 : 0);
        gl.uniform1f(u.uZoom, solo ? 2.6 : 4.1);
        const startedAt = performance.now();
        const draw = () => {
            const time = still ? 1.1 : (performance.now() - startedAt) / 1000;
            gl.uniform1f(u.uTime, time);
            const scrolled = still || solo ? 1 : progress.get();
            gl.uniform1f(u.uGrow, scrolled);
            gl.uniform1f(u.uTurn, still ? 0.7 : 0.7 + time * 0.12 + scrolled * 1.6);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        };

        let frame = 0;
        let visible = false;
        const loop = () => {
            draw();
            frame = visible && !still ? requestAnimationFrame(loop) : 0;
        };
        const io = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            if (visible && !frame) loop();
        });
        const ro = new ResizeObserver(() => {
            resize();
            draw();
        });
        const themeWatch = new MutationObserver(() => {
            readColors();
            draw();
        });

        readColors();
        resize();
        io.observe(canvas);
        ro.observe(canvas);
        themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
        return () => {
            cancelAnimationFrame(frame);
            io.disconnect();
            ro.disconnect();
            themeWatch.disconnect();
            gl.getExtension('WEBGL_lose_context')?.loseContext();
        };
    }, [still, solo, progress]);

    return <canvas ref={ref} aria-hidden="true" className={`[image-rendering:pixelated] ${className}`} />;
}
