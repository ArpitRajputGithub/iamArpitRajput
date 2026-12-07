'use client';

import { useEffect, useRef, useState } from 'react';
import { useReducedMotion, useScroll } from 'motion/react';
import { DOT, paintDots } from '@/lib/dither';

const GUTTER = 14; // dots kept free on the left for the row labels
const PEAK = 3.2; // the tallest peak, in row spacings: ridges overlap like a pulsar chart
const smoothstep = (t) => t * t * (3 - 2 * t);
const dayLabel = (date) => new Date(`${date}T00:00:00`).toLocaleDateString('en', { month: 'short', day: 'numeric' });

// Stacked ridgelines in printed dots: one ridge per entry of `ridges` (back to front), each a line graph of its
// days' counts, and every ridge hides the ones behind it. With `reveal`, ridges rise in from the back as the
// visitor scrolls past. Hovering shows the day under the pointer. Reduced motion gets the finished frame.
export default function Ridgeline({ ridges, reveal = true, className = '' }) {
    const wrap = useRef(null);
    const canvas = useRef(null);
    const layout = useRef(null); // the last painted geometry, for hover
    const still = useReducedMotion();
    const { scrollYProgress } = useScroll({ target: wrap, offset: ['start end', 'end 0.65'] });
    const [hover, setHover] = useState(null);

    useEffect(() => {
        const el = canvas.current;
        const n = ridges.length;
        const scale = Math.sqrt(Math.max(1, ...ridges.flatMap((r) => r.days.map((d) => d.count)))); // sqrt tames the odd huge day
        let frame = 0;
        let visible = false;

        const paint = () => {
            frame = 0;
            const w = Math.max(1, Math.round(el.clientWidth / DOT));
            const h = Math.max(1, Math.round(el.clientHeight / DOT));
            const spacing = (h - 3) / (n - 1 + PEAK);
            const progress = still || !reveal ? 1 : scrollYProgress.get();
            const rows = ridges.map((ridge, i) => {
                const rise = smoothstep(Math.min(1, Math.max(0, (progress - (0.7 * i) / n) / 0.3))); // back rows first
                const base = 2 + PEAK * spacing + i * spacing;
                const last = ridge.days.length - 1;
                const height = new Float32Array(w).fill(NaN); // 0..1 per dot column; NaN where the ridge has no days (future)
                for (let x = GUTTER; x < w; x++) {
                    const t = ((x - GUTTER) / Math.max(1, w - 1 - GUTTER)) * 30; // day of month, 0..30
                    if (t > last + 0.5) break;
                    let sum = 0;
                    let weight = 0;
                    for (let d = Math.max(0, Math.floor(t) - 3); d <= Math.min(last, Math.ceil(t) + 3); d++) {
                        const k = Math.exp(-((t - d) ** 2)); // a light Gaussian blur over neighbouring days
                        sum += (Math.sqrt(ridge.days[d].count) / scale) * k;
                        weight += k;
                    }
                    height[x] = weight ? sum / weight : 0;
                }
                const top = height.map((v) => base - rise * v * PEAK * spacing);
                return { rise, base, height, top, last };
            });
            layout.current = { rows, w, h, spacing };

            paintDots(el, (x, y) => {
                // The frontmost ridge whose line is above this dot owns it (and hides everything behind)
                for (let i = n - 1; i >= 0; i--) {
                    const row = rows[i];
                    const top = row.top[x];
                    if (!row.rise || Number.isNaN(top) || y < top) continue;
                    const gap = (v) => (Number.isFinite(v) ? Math.abs(top - v) : 0); // ridge ends and edges have no neighbour
                    const steep = Math.max(1, gap(row.top[x - 1]), gap(row.top[x + 1])); // keeps steep slopes unbroken
                    const v = row.height[x] * row.rise;
                    if (y - top < steep) return v > 0.45 ? 1 : 0.67; // the ridge line, one ink per stretch: busy days in the second ink, the rest in ember
                    return 0.8 * v * Math.exp(-(y - top) / 3); // a glow under tall peaks, fading to blank paper
                }
                return 0;
            });
        };
        const request = () => {
            if (visible && !frame) frame = requestAnimationFrame(paint);
        };

        const io = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            request();
        });
        const ro = new ResizeObserver(paint);
        const themeWatch = new MutationObserver(paint);
        const stopScroll = still || !reveal ? () => {} : scrollYProgress.on('change', request);
        io.observe(el);
        ro.observe(el);
        themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
        return () => {
            cancelAnimationFrame(frame);
            io.disconnect();
            ro.disconnect();
            themeWatch.disconnect();
            stopScroll();
        };
    }, [ridges, reveal, still, scrollYProgress]);

    // Hover: find the ridge line nearest the pointer and the day under it
    const onMove = (e) => {
        const g = layout.current;
        if (!g) return;
        const box = e.currentTarget.getBoundingClientRect();
        const x = Math.round(((e.clientX - box.left) / box.width) * g.w);
        const y = ((e.clientY - box.top) / box.height) * g.h;
        const i = g.rows.findLastIndex((row) => row.rise && !Number.isNaN(row.top[x]) && Math.abs(y - row.top[x]) < g.spacing * 0.8);
        const day = i < 0 ? null : ridges[i].days[Math.round(((x - GUTTER) / Math.max(1, g.w - 1 - GUTTER)) * 30)];
        setHover(day?.date ? { left: e.clientX - box.left, top: e.clientY - box.top, text: `${dayLabel(day.date)} · ${day.count} contribution${day.count === 1 ? '' : 's'}` } : null);
    };

    return (
        <div ref={wrap} data-js-only className={`relative ${className}`}>
            <canvas
                ref={canvas}
                aria-hidden="true"
                onPointerMove={onMove}
                onPointerLeave={() => setHover(null)}
                className="block size-full [image-rendering:pixelated]"
            />
            {ridges.map(
                (ridge, i) =>
                    ridge.label && (
                        <span
                            key={ridge.label}
                            aria-hidden="true"
                            className="pointer-events-none absolute left-0 -translate-y-full font-mono text-[11px] leading-none text-muted"
                            style={{ top: `${((PEAK + i) / (ridges.length - 1 + PEAK)) * 100}%` }}
                        >
                            {ridge.label}
                        </span>
                    )
            )}
            {hover && (
                <span
                    aria-hidden="true"
                    className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[140%] rounded bg-fg px-2 py-0.5 font-mono text-[11px] whitespace-nowrap text-bg"
                    style={{ left: hover.left, top: hover.top }}
                >
                    {hover.text}
                </span>
            )}
        </div>
    );
}
