'use client';

import { useEffect, useRef } from 'react';
import { animate, inView } from 'motion/react';

// A number that counts up from 0 the first time it's seen: on scroll, or when the closed row it sits in is opened.
// The real text ("99.9%", "1,234") never leaves the page. The running count is painted over it (.count in
// globals.css), so nothing shifts, and copying, printing and screen readers always get the final value.
export default function Count({ children }) {
    const ref = useRef(null);

    useEffect(() => {
        const el = ref.current;
        const { top, bottom } = el.getBoundingClientRect();
        if (bottom > 0 && top < innerHeight) return; // on screen before JavaScript was ready: don't snatch it back to 0

        const [, number, suffix] = children.match(/^([\d.,]+)(.*)$/);
        const digits = number.split('.')[1]?.length ?? 0;
        const show = (n) => {
            el.dataset.count = n.toLocaleString('en', { minimumFractionDigits: digits, maximumFractionDigits: digits }) + suffix;
        };
        const done = () => delete el.dataset.count;

        let run;
        show(0);
        const stop = inView(el, () => {
            run = animate(0, Number(number.replaceAll(',', '')), { duration: 1.4, ease: [0.22, 1, 0.36, 1], onUpdate: show, onComplete: done });
        });
        return () => {
            stop();
            run?.stop();
            done();
        };
    }, [children]);

    return (
        <span ref={ref} className="count">
            {children}
        </span>
    );
}

// Counts the measurements in a line of text ("95%", "15+") and leaves every other number, such as a year, alone
export function CountIn({ children }) {
    return children.split(/(\d[\d.,]*[%+])/).map((part, i) => (i % 2 ? <Count key={i}>{part}</Count> : part));
}
