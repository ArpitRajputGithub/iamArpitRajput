'use client';

import { useEffect, useRef } from 'react';
import { inView } from 'motion/react';

// A highlighter stroke that sweeps under a key phrase once, when the whole phrase has risen past the lower
// 30% of the screen: where people read, and where the home page's statement is fully lit. Drawn by .mark in globals.css.
export default function Mark({ children }) {
    const ref = useRef(null);

    useEffect(() => inView(ref.current, (el) => void (el.dataset.drawn = ''), { margin: '0px 0px -30% 0px', amount: 'all' }), []);

    return (
        <mark ref={ref} className="mark">
            {children}
        </mark>
    );
}
