'use client';

import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { noise, paintDots } from '@/lib/dither';

// A band of dots that thins out like a decaying signal: where a dashed section line trails off, and the footer's
// noise floor. `dense` is the edge with the most ink ('top' or 'bottom'). With `scroll` the dots drift as the page
// scrolls; with `live` they drift on their own (~12 fps). Nothing runs off screen; reduced motion gets one still frame.
export default function DitherField({ dense = 'top', scroll = false, live = false, className = '' }) {
    const ref = useRef(null);
    const still = useReducedMotion();

    useEffect(() => {
        const canvas = ref.current;
        const startedAt = performance.now();
        let frame = 0;
        let timer = 0;
        let visible = false;

        const paint = () => {
            frame = 0;
            const drift = still ? 0 : (scroll ? scrollY * 0.012 : 0) + (live ? ((performance.now() - startedAt) / 1000) * 0.8 : 0);
            paintDots(canvas, (x, y, w, h) => {
                const edge = dense === 'top' ? 1 - y / h : y / h; // 1 at the dense edge, 0 at the other
                // Mostly faint dots with the odd ember one, thinning out fast: a trace, not a bar
                return edge ** 2 * (0.1 + 0.6 * noise(x * 0.12 + drift, y * 0.35 - drift * 0.3));
            });
        };
        const request = () => {
            if (visible && !frame) frame = requestAnimationFrame(paint);
        };
        const io = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            clearInterval(timer);
            if (visible && live && !still) timer = setInterval(request, 80); // the live drift ticks only while on screen
            request();
        });
        const ro = new ResizeObserver(paint);
        const themeWatch = new MutationObserver(paint);

        io.observe(canvas);
        ro.observe(canvas);
        themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
        if (scroll && !still) addEventListener('scroll', request, { passive: true });
        return () => {
            cancelAnimationFrame(frame);
            clearInterval(timer);
            io.disconnect();
            ro.disconnect();
            themeWatch.disconnect();
            removeEventListener('scroll', request);
        };
    }, [dense, scroll, live, still]);

    return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none block w-full [image-rendering:pixelated] ${className}`} />;
}
