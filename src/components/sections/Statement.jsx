'use client';

import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import DitherCubes from '../fx/DitherCubes';
import DitherField from '../fx/DitherField';

const text = "Software engineering is more than writing code. It's about solving problems, building systems that scale, and creating value for users.";
const words = text.split(' ');
const accentFrom = words.indexOf('creating'); // the last phrase is set in the signal colour

// Each word's opacity follows its own slice of the scroll progress, so the sentence lights up as you read.
// Unlit words stay readable (0.35), and with reduced motion every word is lit from the start.
function Word({ progress, index, still, children }) {
    const start = index / words.length;
    const opacity = useTransform(progress, [start, start + 1 / words.length], [still ? 1 : 0.35, 1]);
    return (
        <motion.span data-reveal style={{ opacity }} className={index >= accentFrom ? 'text-signal' : undefined}>
            {children}{' '}
        </motion.span>
    );
}

export default function Statement() {
    const ref = useRef(null);
    const still = useReducedMotion();
    // Fully lit by the time the sentence reaches the middle of the screen, where people read it
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.7'] });

    return (
        <section aria-label="Philosophy" className="relative border-t border-dashed border-line-strong py-24 sm:py-32">
            {/* The dashed line above trails off into dots, and the section dissolves into the next one; both drift as you scroll */}
            <DitherField dense="top" scroll className="absolute inset-x-0 top-0 h-12" />
            <DitherField dense="bottom" scroll className="absolute inset-x-0 bottom-0 h-12" />
            <p ref={ref} className="text-4xl leading-[1.08] font-extrabold tracking-tight sm:text-6xl">
                {words.map((word, i) => (
                    <Word key={i} progress={scrollYProgress} index={i} still={still}>
                        {word}
                    </Word>
                ))}
            </p>
            {/* A live cluster under the sentence: it scales out from 1 node to 9 as the visitor scrolls past */}
            <DitherCubes className="mt-10 h-56 w-full sm:h-72" />
        </section>
    );
}
