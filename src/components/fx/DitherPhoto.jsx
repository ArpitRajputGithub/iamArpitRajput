'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { inkLevels, paintDots } from '@/lib/dither';

const STEPS = [12, 6, 3]; // dot sizes in px, coarse → fine
const STEP_MS = 320;

// The photo arrives like an image over a slow line: coarse dots, finer dots, then the real photo.
// Without JavaScript, or with reduced motion, the photo simply shows.
export default function DitherPhoto({ src, alt, size = 84 }) {
    const img = useRef(null);
    const canvas = useRef(null);
    const still = useReducedMotion();
    // Starts as dots (an empty frame until the first dots are drawn), so the real photo never shows first.
    // Without JavaScript the noscript style shows the photo (data-reveal); with reduced motion it shows straight away.
    const [phase, setPhase] = useState('dots');

    useLayoutEffect(() => {
        if (still) return setPhase('photo');
        const photo = img.current;
        let timer = 0;
        let cancelled = false;

        const resolve = () => {
            const ink = inkLevels();
            const sample = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
            let i = 0;
            const step = () => {
                if (cancelled) return;
                if (i === STEPS.length) return setPhase('photo');
                const dot = STEPS[i++];
                const n = Math.max(1, Math.round(canvas.current.clientWidth / dot)); // the same grid paintDots uses
                sample.canvas.width = sample.canvas.height = n;
                sample.drawImage(photo, 0, 0, n, n); // the browser averages the photo down to one value per dot
                const px = sample.getImageData(0, 0, n, n).data;
                paintDots(
                    canvas.current,
                    (x, y) => {
                        const j = (y * n + x) * 4;
                        const light = (0.2126 * px[j] + 0.7152 * px[j + 1] + 0.0722 * px[j + 2]) / 255;
                        return ink.paper ? 1 - light : light; // on paper the shadows carry the ink
                    },
                    { dot, ink }
                );
                timer = setTimeout(step, STEP_MS);
            };
            step();
        };

        if (photo.complete && photo.naturalWidth) resolve();
        else photo.addEventListener('load', resolve, { once: true });
        return () => {
            cancelled = true;
            clearTimeout(timer);
            photo.removeEventListener('load', resolve);
        };
    }, [still]);

    const dots = phase === 'dots';
    return (
        <div className="relative shrink-0 overflow-hidden rounded-xl border border-line bg-surface" style={{ width: size, height: size }}>
            <img
                ref={img}
                data-reveal
                src={src}
                alt={alt}
                width={size}
                height={size}
                className={`size-full object-cover grayscale-[35%] transition-opacity duration-300 ${dots ? 'opacity-0 motion-reduce:opacity-100' : ''}`}
            />
            <canvas
                ref={canvas}
                aria-hidden="true"
                className={`absolute inset-0 size-full [image-rendering:pixelated] transition-opacity duration-300 ${dots ? '' : 'opacity-0'}`}
            />
            {/* faint scanlines over the photo */}
            <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(0,0,0,0.12)_0_1px,transparent_1px_3px)]"
            />
        </div>
    );
}
