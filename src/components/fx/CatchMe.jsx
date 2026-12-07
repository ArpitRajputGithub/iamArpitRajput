'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, useSpring } from 'motion/react';
import { unlock } from '@/lib/secrets';

// How far the photo may run from its spot, in px. Only left (into the margin) and a little up or down,
// so it never slides over the role line beside it or the "Hi, I'm" heading below it.
const BOUNDS = { left: -150, right: 0, up: -24, down: 24 };
const STEP = 70; // px per escape
const GIVE_UP_AFTER = 7; // escapes before it lets itself be caught
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

// "Catch me if you can", brought back from the original site. The photo slides away from a mouse cursor
// and stays close to home (the old version jumped anywhere on screen and hid the cursor).
// A tap, a click, or Enter on the keyboard catches it; with reduced motion it never runs.
export default function CatchMe({ children }) {
    const ref = useRef(null);
    const x = useSpring(0, { stiffness: 380, damping: 24 });
    const y = useSpring(0, { stiffness: 380, damping: 24 });
    const reduceMotion = useReducedMotion();
    const [mood, setMood] = useState('running'); // running → tired → caught
    const [bubble, setBubble] = useState(null);
    const escapes = useRef(0);

    useEffect(() => {
        if (reduceMotion || mood !== 'running') return;
        const onMove = (e) => {
            if (e.pointerType !== 'mouse') return; // touch: a tap simply catches it
            const r = ref.current.getBoundingClientRect();
            const dx = r.left + r.width / 2 - e.clientX;
            const dy = r.top + r.height / 2 - e.clientY;
            const distance = Math.hypot(dx, dy) || 1;
            if (distance > r.width * 0.95) return;
            // Never run past the window's left edge (narrow windows have almost no margin)
            const homeLeft = r.left - x.get();
            const minX = Math.max(BOUNDS.left, -(homeLeft - 8));
            const nextX = clamp(x.get() + (dx / distance) * STEP, minX, BOUNDS.right);
            const nextY = clamp(y.get() + (dy / distance) * STEP, BOUNDS.up, BOUNDS.down);
            if (Math.abs(nextX - x.get()) + Math.abs(nextY - y.get()) < 12) return; // cornered: catchable
            x.set(nextX);
            y.set(nextY);
            escapes.current += 1;
            if (escapes.current === 1) setBubble('catch me if you can');
            if (escapes.current >= GIVE_UP_AFTER) {
                setMood('tired');
                setBubble('ok ok, I give up');
                x.set(0); // walks back home, where it can be caught
                y.set(0);
            }
        };
        window.addEventListener('pointermove', onMove, { passive: true });
        return () => window.removeEventListener('pointermove', onMove);
    }, [reduceMotion, mood, x, y]);

    // Speech bubbles fade after a moment
    useEffect(() => {
        if (!bubble) return;
        const id = setTimeout(() => setBubble(null), 2200);
        return () => clearTimeout(id);
    }, [bubble]);

    const catchIt = () => {
        const firstTime = mood !== 'caught';
        setMood('caught');
        x.set(0);
        y.set(0);
        setBubble(firstTime ? 'you got me 👋' : 'still got me');
        unlock('caught');
    };

    return (
        <motion.button
            ref={ref}
            type="button"
            onClick={catchIt}
            aria-label="Catch my photo"
            style={{ x, y }}
            className="relative z-10 shrink-0 cursor-pointer rounded-xl"
        >
            {children}
            <span className="sr-only" aria-live="polite">
                {bubble}
            </span>
            <AnimatePresence>
                {bubble && (
                    <motion.span
                        aria-hidden="true"
                        initial={{ opacity: 0, y: 6, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.2 }}
                        className="absolute -top-9 left-1/2 -translate-x-1/2 rounded-full bg-fg px-2.5 py-1 font-mono text-[11px] whitespace-nowrap text-bg"
                    >
                        {bubble}
                    </motion.span>
                )}
            </AnimatePresence>
        </motion.button>
    );
}
