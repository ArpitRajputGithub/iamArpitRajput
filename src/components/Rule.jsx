'use client';

import { motion } from 'motion/react';
import DitherField from './fx/DitherField';

// A line in the page's frame, drawn along the top edge of its parent (which must be `relative`).
// It runs past the column's dashed walls and fades out toward the screen edges (.rule in globals.css), and
// trails off into a band of dots below. Where it crosses the left wall sits a marker that lights once you
// reach it, so after a scroll the frame shows how far you've read, like a trace being recorded.
// All of that starts at 50rem: below it the column (48rem) fills the screen and the walls touch its edges
// (or are hidden, on phones), so the line and dots stay inside the column and there is no marker.
// `scroll` makes the dots drift as the page scrolls; `dots={false}` leaves the line bare.
export default function Rule({ dots = true, scroll = false }) {
    return (
        <>
            <span aria-hidden="true" className="rule" />
            {/* Centred on the wall: 24px padding plus half of the 1px border. JS only (data-js-only): without
                it the marker could never light, so the no-JS style in layout.jsx removes it */}
            <span
                aria-hidden="true"
                data-js-only
                className="absolute top-[0.5px] left-[-24.5px] z-10 hidden size-[7px] -translate-1/2 border border-line-strong bg-bg min-[50rem]:block"
            >
                <motion.span
                    className="absolute -inset-px bg-signal"
                    initial={{ scale: 0 }}
                    whileInView={{ scale: 1 }}
                    viewport={{ once: true, margin: '0px 0px -15% 0px' }}
                    transition={{ duration: 0.5 }}
                />
            </span>
            {/* Starts 1px down so the dots never paint over the line. A canvas doesn't stretch between left and
                right like a div, so it gets an explicit width: wall to wall */}
            {dots && (
                <DitherField
                    dense="top"
                    scroll={scroll}
                    className="absolute top-px left-0 h-10 min-[50rem]:-left-6 min-[50rem]:w-[calc(100%+3rem)]"
                />
            )}
        </>
    );
}
