'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { books } from '@/lib/site';
import { unlock } from '@/lib/secrets';
import { readJSON, writeJSON } from '@/lib/storage';
import { Eyebrow } from '../ui';

const spring = { type: 'spring', stiffness: 260, damping: 30 };
const heights = [176, 166, 184, 170]; // uneven spines look like a real shelf
const lastName = (author) => author.split(' ').at(-1);
const SHELF_KEY = 'shelf'; // which books this visitor has pulled out, for the Bookworm secret

// A spine on the shelf. Shares its layoutId with the 3D book, so Motion morphs one into the other.
function Spine({ book, index, onPick }) {
    return (
        <motion.button
            layoutId={`book-${book.title}`}
            transition={spring}
            whileHover={{ y: -10 }}
            onClick={onPick}
            aria-label={`Pull out ${book.title} by ${book.author}`}
            style={{ background: book.color, height: heights[index % heights.length] }}
            className="relative isolate flex w-10 flex-col items-center justify-between overflow-hidden rounded-[3px] py-2 text-[#f6f1e7]"
        >
            {/* A round spine in printed dots: light down the left edge, shadow down the right */}
            <span aria-hidden="true" className="dither-25 absolute inset-y-0 left-0 -z-10 w-2 bg-white/30" />
            <span aria-hidden="true" className="dither-50 absolute inset-y-0 right-0 -z-10 w-2.5 bg-black/45" />
            <span className="w-full border-b border-white/25 pb-1.5 text-center font-mono text-[10px] uppercase">
                {lastName(book.author).slice(0, 6)}
            </span>
            <span className="flex-1 truncate py-2 font-sans text-xs font-bold [writing-mode:vertical-rl]">{book.spine ?? book.title}</span>
            <span className="w-full border-t border-white/25 pt-1 text-center font-mono text-[10px]">{index + 1}</span>
        </motion.button>
    );
}

// The pulled-out book: a CSS 3D box (faces in globals.css) that Motion turns toward you on hover
function Book({ book }) {
    return (
        <motion.div layoutId={`book-${book.title}`} transition={spring} className="book3d" style={{ '--book': book.color }}>
            <motion.div
                className="book3d-inner"
                initial={{ rotateY: 0 }}
                animate={{ rotateY: 28 }}
                whileHover={{ rotateY: 6, y: -6 }}
                transition={spring}
            >
                <div className="book3d-front flex flex-col justify-between p-4 text-[#f6f1e7]">
                    <span className="text-[17px] leading-[1.1] font-extrabold">{book.title}</span>
                    <span className="border-t border-white/30 pt-2 font-mono text-[11px] tracking-[0.08em] uppercase">{book.author}</span>
                </div>
                <div className="book3d-spine" />
                <div className="book3d-pages" />
                <div className="book3d-top" />
            </motion.div>
        </motion.div>
    );
}

export default function Reading() {
    const [current, setCurrent] = useState(Math.max(0, books.findIndex((b) => b.current)));
    const [seen, setSeen] = useState(() => [current]);
    const infoRef = useRef(null);

    // Books pulled on earlier visits count too
    useEffect(() => setSeen((now) => [...new Set([...readJSON(SHELF_KEY, []), ...now])]), []);

    // Bookworm secret: every book has been pulled off the shelf at least once
    const pick = (i) => {
        const nextSeen = seen.includes(i) ? seen : [...seen, i];
        setCurrent(i);
        setSeen(nextSeen);
        writeJSON(SHELF_KEY, nextSeen);
        if (nextSeen.length === books.length) unlock('bookworm');
        infoRef.current?.focus({ preventScroll: true }); // the pressed spine turns into the book and leaves the page; keep keyboard focus nearby
    };
    const book = books[current];

    return (
        <div className="grid items-end gap-10 sm:grid-cols-[auto_1fr]">
            <LayoutGroup>
                <ul aria-label="Bookshelf" className="flex h-[212px] items-end gap-1.5 border-b-2 border-line-strong px-1">
                    {books.map((b, i) => (
                        <li key={b.title} className="flex items-end">
                            {i === current ? <Book book={b} /> : <Spine book={b} index={i} onPick={() => pick(i)} />}
                        </li>
                    ))}
                </ul>
            </LayoutGroup>

            <div ref={infoRef} tabIndex={-1} aria-live="polite" className="min-h-40 min-w-0 [overflow-wrap:anywhere]">
                <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                        key={book.title}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.25 }}
                    >
                        <Eyebrow>{book.current ? 'Reading now' : `From my shelf · ${current + 1} of ${books.length}`}</Eyebrow>
                        <h3 className="mt-3 text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl">{book.title}</h3>
                        <p className="mt-2 text-muted">{book.author}</p>
                    </motion.div>
                </AnimatePresence>
                <p className="mt-6 font-mono text-xs text-muted">Tap a spine to pull it off the shelf.</p>
            </div>
        </div>
    );
}
