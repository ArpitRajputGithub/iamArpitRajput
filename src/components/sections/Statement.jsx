'use client';

import { useMemo, useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import DitherField from '../fx/DitherField';
import Ridgeline from '../fx/Ridgeline';
import { socials } from '@/lib/site';

const text = "Software engineering is more than writing code. It's about solving problems, building systems that scale, and creating value for users.";
const words = text.split(' ');
const accentFrom = words.indexOf('creating'); // the last phrase is set in the signal colour

// Each word's opacity follows its own slice of the scroll progress, so the sentence lights up as you read.
// Unlit words stay readable (0.35), and with reduced motion every word is lit from the start (CSS, so the server agrees).
function Word({ progress, index, children }) {
    const start = index / words.length;
    const opacity = useTransform(progress, [start, start + 1 / words.length], [0.35, 1]);
    return (
        <motion.span data-reveal style={{ opacity }} className={`motion-reduce:opacity-100! ${index >= accentFrom ? 'text-signal' : ''}`}>
            {children}{' '}
        </motion.span>
    );
}

const MONTH = (key) => new Date(`${key}-01T00:00:00`).toLocaleDateString('en', { month: 'short' }).toLowerCase();

// `year` is the last year of GitHub contributions ({ days, total }, from lib/github.js), or null if it couldn't be read
export default function Statement({ year }) {
    const ref = useRef(null);
    // One ridge per month, the last 12 months (the current month runs up to today)
    const months = useMemo(() => {
        if (!year) return null;
        const byMonth = new Map();
        for (const day of year.days) byMonth.set(day.date.slice(0, 7), [...(byMonth.get(day.date.slice(0, 7)) ?? []), day]);
        return [...byMonth].slice(-12).map(([key, days]) => ({ key, label: MONTH(key), days, total: days.reduce((s, d) => s + d.count, 0) }));
    }, [year]);
    const busiest = months?.reduce((a, b) => (b.total > a.total ? b : a));
    const github = socials.find((s) => s.icon === 'github').href;
    // Fully lit by the time the sentence reaches the middle of the screen, where people read it
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.7'] });

    return (
        <section aria-label="Philosophy" className="relative border-t border-dashed border-line-strong py-24 sm:py-32">
            {/* The dashed line above trails off into dots, and the section dissolves into the next one; both drift as you scroll */}
            <DitherField dense="top" scroll className="absolute inset-x-0 top-0 h-12" />
            <DitherField dense="bottom" scroll className="absolute inset-x-0 bottom-0 h-12" />
            <p ref={ref} className="text-4xl leading-[1.08] font-extrabold tracking-tight sm:text-6xl">
                {words.map((word, i) => (
                    <Word key={i} progress={scrollYProgress} index={i}>
                        {word}
                    </Word>
                ))}
            </p>
            {/* A year of shipping: real GitHub activity, one ridge per month, rising in as you scroll past */}
            {months && (
                <figure className="mt-12">
                    <Ridgeline ridges={months} className="h-56 w-full sm:h-72" />
                    <figcaption className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 font-mono text-xs text-muted">
                        <span>
                            <span className="text-fg">{year.total.toLocaleString('en')}</span> contributions on GitHub in the last year · one ridge per month
                        </span>
                        <a href={github} target="_blank" rel="noopener noreferrer" className="underline decoration-line-strong underline-offset-4 hover:text-fg hover:decoration-signal">
                            github ↗
                        </a>
                        <span className="sr-only">
                            Busiest month: {new Date(`${busiest.key}-01T00:00:00`).toLocaleDateString('en', { month: 'long', year: 'numeric' })}, with {busiest.total} contributions.
                        </span>
                    </figcaption>
                </figure>
            )}
        </section>
    );
}
