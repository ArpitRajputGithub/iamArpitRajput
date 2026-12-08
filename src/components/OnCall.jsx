'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { unlock } from '@/lib/secrets';
import { readJSON, writeJSON } from '@/lib/storage';

// Simulated alerts. Nothing here is a real incident; every alert on screen says "simulated".
const ALERTS = [
    { text: '500 · GET /projects', sev: 'SEV2' },
    { text: 'db latency p99 2.3s', sev: 'SEV2' },
    { text: 'pod crashlooping · api-7f9c', sev: 'SEV1' },
    { text: 'tls cert expires in 2h', sev: 'SEV3' },
    { text: 'queue backlog 12k jobs', sev: 'SEV2' },
    { text: 'memory 94% · worker-2', sev: 'SEV3' },
    { text: 'disk 91% · /var/log', sev: 'SEV3' },
    { text: 'error rate 7% · checkout', sev: 'SEV1' },
];
const SPAWN_AT_MS = [0, 800, 1800, 3000, 4200]; // five alerts per round
const PAGER_MS = 20_000;
const ALERT_MAX_WIDTH = 330; // px; positions keep the whole alert on screen
const BEST_KEY = 'oncall-best';

// A new round: each alert gets its own row (so none overlap) and a random spot that stays on screen
function newRound() {
    const pick = [...ALERTS].sort(() => Math.random() - 0.5).slice(0, SPAWN_AT_MS.length);
    const room = Math.max(0, innerWidth - Math.min(ALERT_MAX_WIDTH, innerWidth - 16) - 16);
    return pick.map((alert, i) => ({
        ...alert,
        id: i,
        at: SPAWN_AT_MS[i],
        resolvedAt: null,
        left: Math.round(8 + Math.random() * room),
        top: Math.round(innerHeight * (0.18 + i * 0.12)),
    }));
}

// The footer's "all systems operational" doubles as the start (and stop) button of a tiny on-call drill:
// five simulated alerts pop up and you resolve them before the pager runs out. Esc stops it at any time,
// and the page underneath stays fully usable. One ticker drives which alerts show, the pager and the end.
export default function OnCall() {
    const [phase, setPhase] = useState('idle'); // idle → running → done
    const [round, setRound] = useState([]);
    const [elapsed, setElapsed] = useState(0);
    const [result, setResult] = useState(null);
    const [best, setBest] = useState(null);
    const [announcement, setAnnouncement] = useState('');
    const startedAt = useRef(0);
    const playAgainRef = useRef(null);
    const statusRef = useRef(null);

    useEffect(() => setBest(readJSON(BEST_KEY, null)), []);

    const start = useCallback(() => {
        setResult(null);
        setRound(newRound());
        setElapsed(0);
        startedAt.current = performance.now();
        setPhase('running');
        setAnnouncement(`Simulated incident drill started: ${SPAWN_AT_MS.length} alerts, ${PAGER_MS / 1000} seconds on the pager.`);
    }, []);

    const stop = useCallback(() => {
        setRound([]);
        setPhase('idle');
        setAnnouncement('Drill stopped.');
    }, []);

    // Start from the status button or the terminal's `oncall` command; Esc stops a running drill
    // (unless something else already used that Esc, like closing the search)
    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && !e.defaultPrevented && stop();
        window.addEventListener('oncall:start', start);
        if (phase === 'running') window.addEventListener('keydown', onKey);
        return () => {
            window.removeEventListener('oncall:start', start);
            window.removeEventListener('keydown', onKey);
        };
    }, [phase, start, stop]);

    // The one ticker
    useEffect(() => {
        if (phase !== 'running') return;
        const id = setInterval(() => setElapsed(performance.now() - startedAt.current), 200);
        return () => clearInterval(id);
    }, [phase]);

    const allResolved = round.length > 0 && round.every((a) => a.resolvedAt !== null);
    const timeUp = elapsed >= PAGER_MS;

    // End of the round: every alert resolved (a win) or the pager ran out
    useEffect(() => {
        if (phase !== 'running' || !(allResolved || timeUp)) return;
        const resolved = round.filter((a) => a.resolvedAt !== null);
        const mttr = resolved.length ? resolved.reduce((sum, a) => sum + (a.resolvedAt - a.at), 0) / resolved.length / 1000 : null;
        const isBest = allResolved && (best === null || mttr < best);
        if (allResolved) unlock('oncall');
        if (isBest) {
            writeJSON(BEST_KEY, mttr);
            setBest(mttr);
        }
        setResult({ allResolved, resolved: resolved.length, mttr, isBest });
        setRound([]);
        setPhase('done');
        setAnnouncement(
            `Drill over: ${resolved.length} of ${round.length} alerts resolved${mttr === null ? '' : `, mean time to resolve ${mttr.toFixed(1)} seconds`}.`
        );
    }, [phase, allResolved, timeUp, round, best]);

    // Keyboard users were on an alert that just disappeared: move them to "play again"
    useEffect(() => {
        if (phase === 'done') playAgainRef.current?.focus();
    }, [phase]);

    const showing = round.filter((a) => a.at <= elapsed && a.resolvedAt === null);
    const resolve = (id) => {
        setRound((list) => list.map((a) => (a.id === id && a.resolvedAt === null ? { ...a, resolvedAt: performance.now() - startedAt.current } : a)));
        // The pressed alert disappears: move keyboard focus to the next open one, or back to the status button
        const next = showing.find((a) => a.id !== id);
        (next ? document.querySelector(`[data-alert="${next.id}"]`) : statusRef.current)?.focus({ preventScroll: true }); // never jump the page to the footer
    };
    const open = round.filter((a) => a.resolvedAt === null).length;
    const secondsLeft = Math.max(0, Math.ceil((PAGER_MS - elapsed) / 1000));
    const running = phase === 'running';

    return (
        <>
            {/* One button for both states, so keyboard focus stays put when the drill starts or stops */}
            <button
                ref={statusRef}
                type="button"
                onClick={running ? stop : start}
                aria-label={running ? 'Stop the simulated incident drill' : 'All systems operational. Start a simulated incident drill'}
                className={`group flex min-h-6 items-center gap-1.5 transition-colors duration-150 pointer-coarse:min-h-8 ${running ? 'text-danger' : 'hover:text-fg'}`}
            >
                <span className={`size-1.5 rounded-full ${running ? 'animate-pulse bg-danger motion-reduce:animate-none' : 'bg-ok'}`} />
                {running ? (
                    <>
                        {open} open · {secondsLeft}s · simulated · <span className="underline decoration-dotted underline-offset-2">stop</span>
                    </>
                ) : (
                    <>
                        all systems operational
                        {/* Shown on hover or focus; touch screens have no hover, so there it always shows */}
                        <span className="hidden text-signal group-hover:inline group-focus-visible:inline pointer-coarse:inline">· simulate an incident?</span>
                        {best !== null && <span className="hidden sm:inline">· best MTTR {best.toFixed(1)}s</span>}
                    </>
                )}
            </button>
            <p className="sr-only" aria-live="polite">
                {announcement}
            </p>

            {typeof document !== 'undefined' &&
                createPortal(
                    <>
                        <AnimatePresence>
                            {showing.map((a) => (
                                <motion.button
                                    key={a.id}
                                    data-alert={a.id}
                                    type="button"
                                    onClick={() => resolve(a.id)}
                                    initial={{ opacity: 0, scale: 0.6 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.18 } }}
                                    transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                                    style={{ left: a.left, top: a.top, maxWidth: 'calc(100vw - 16px)' }}
                                    aria-label={`Resolve simulated alert: ${a.text}`}
                                    className="fixed z-50 flex items-center gap-2 overflow-hidden rounded-lg border border-danger/60 bg-card px-3 py-2 font-mono text-xs whitespace-nowrap text-fg shadow-[0_12px_30px_-12px_color-mix(in_srgb,var(--danger)_60%,transparent)] hover:border-danger"
                                >
                                    <span className="size-2 shrink-0 animate-pulse rounded-full bg-danger motion-reduce:animate-none" />
                                    <span className="shrink-0 rounded bg-danger/15 px-1 text-[11px] text-danger">{a.sev}</span>
                                    <span className="truncate">{a.text}</span>
                                    <span className="shrink-0 text-muted">· simulated · resolve</span>
                                </motion.button>
                            ))}
                        </AnimatePresence>

                        {phase === 'done' && result && (
                            <div className="postmortem font-mono text-xs">
                                <p className="tracking-[0.08em] text-muted uppercase">Postmortem · simulated drill</p>
                                <p className={`mt-2 text-sm ${result.allResolved ? 'text-ok' : 'text-danger'}`}>
                                    {result.resolved}/{SPAWN_AT_MS.length} alerts resolved
                                    {result.allResolved ? '' : ' · pager escalated 😬'}
                                </p>
                                {result.mttr !== null && (
                                    <p className="mt-1 text-muted">
                                        MTTR {result.mttr.toFixed(1)}s{result.isBest ? ' · new best' : best !== null ? ` · best ${best.toFixed(1)}s` : ''}
                                    </p>
                                )}
                                <p className="mt-2 text-muted">Root cause: someone clicked “simulate an incident”.</p>
                                <p className="text-muted">
                                    Action items: {result.allResolved ? "none. you'd do fine on-call." : 'try again, faster.'}
                                </p>
                                <div className="mt-3 flex gap-2 font-sans">
                                    <button ref={playAgainRef} type="button" onClick={start} className="rounded-full bg-fg px-3 py-1 text-xs font-medium text-bg">
                                        play again
                                    </button>
                                    <button type="button" onClick={() => setPhase('idle')} className="rounded-full border border-line px-3 py-1 text-xs">
                                        close
                                    </button>
                                </div>
                            </div>
                        )}
                    </>,
                    document.body
                )}
        </>
    );
}
