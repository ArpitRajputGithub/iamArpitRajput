'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { unlock } from '@/lib/secrets';
import Reveal from '../Reveal';

// Arpit's own one-liners from the original site's "build your stack" game; the first matching rule wins.
// Changed: the 1Fi-era "current fintech backend lane" line is neutral until the Vaatun wording is decided,
// and the React Native + Expo rule is gone because Expo is not in the skills list (it could never show).
// Returns [line, specific]. Only the specific combos count for the "Stack whisperer" secret;
// the two generic lines (any 3 or 5 packages) still answer, but don't unlock it.
function oneLiner(stack) {
    const has = (...names) => names.every((n) => stack.includes(n));
    if (has('React', 'Node.js', 'MongoDB')) return ['This looks like a solid full-stack setup', true];
    if (has('Next.js', 'TypeScript') && stack.length >= 3) return ["I've built production systems with this stack", true];
    if (has('NestJS', 'PostgreSQL', 'Kubernetes')) return ["That's right in my backend lane", true];
    if (has('FastAPI', 'AWS', 'Firebase Cloud Messaging')) return ['This maps well to healthcare and notification-heavy systems', true];
    if (has('React', 'TypeScript', 'Tailwind CSS')) return ['Modern frontend development at its finest', true];
    if (has('Docker', 'Kubernetes')) return ['Containerized deployment workflows are my thing', true];
    if (has('Docker', 'AWS')) return ['Cloud-native deployment expertise', true];
    if ((has('MongoDB') || has('PostgreSQL')) && has('Redis')) return ['Data architecture and scaling? I got you', true];
    if (has('React Native', 'Node.js', 'MongoDB')) return ['A strong stack for social and mobile products', true];
    if (stack.length >= 5) return ["That's a powerful tech stack!", false];
    if (stack.length >= 3) return ["Great combination! Let's build something", false];
    return [null, false];
}

// The `npm ls` tree, where every package can be "installed" into a stack that answers back
export default function StackBuilder({ groups }) {
    const [stack, setStack] = useState([]);
    const [message] = oneLiner(stack);

    const toggle = (skill) => {
        const next = stack.includes(skill) ? stack.filter((x) => x !== skill) : [...stack, skill];
        setStack(next);
        if (oneLiner(next)[1]) unlock('stack'); // a no-op after the first time
    };

    return (
        <>
            <div className="mt-1 grid gap-x-10 sm:grid-cols-2">
                {groups.map(([group, skills], g) => {
                    const lastGroup = g === groups.length - 1;
                    return (
                        <Reveal key={group} index={g} className="mt-2">
                            <p>
                                <span aria-hidden="true" className="whitespace-pre text-line-strong">
                                    {lastGroup ? '└─ ' : '├─ '}
                                </span>
                                {group.toLowerCase()}
                            </p>
                            <ul>
                                {skills.map((skill, i) => {
                                    const installed = stack.includes(skill);
                                    return (
                                        <li key={skill}>
                                            <button
                                                type="button"
                                                aria-pressed={installed}
                                                aria-label={skill}
                                                onClick={() => toggle(skill)}
                                                className={`group/dep flex w-full text-left transition-colors duration-150 ${installed ? 'text-signal' : 'text-muted hover:text-fg'}`}
                                            >
                                                <span aria-hidden="true" className="whitespace-pre text-line-strong">
                                                    {lastGroup ? '   ' : '│  '}
                                                    {i === skills.length - 1 ? '└─ ' : '├─ '}
                                                </span>
                                                <span>{skill.toLowerCase()}</span>
                                                {installed && <span className="ml-2 text-xs">✓</span>}
                                                <span className="ml-2 text-xs opacity-0 transition-opacity duration-150 group-hover/dep:opacity-100 group-focus-visible/dep:opacity-100">
                                                    {installed ? '− uninstall' : '+ install'}
                                                </span>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        </Reveal>
                    );
                })}
            </div>

            <div className="mt-5 border-t border-dashed border-line pt-4" aria-live="polite">
                {stack.length === 0 ? (
                    <p className="text-muted">
                        <span className="text-signal">$</span> click any package to <span className="text-fg">npm install</span> it into your stack
                    </p>
                ) : (
                    <>
                        <div className="flex items-start justify-between gap-4">
                            <p className="text-muted">
                                <span className="text-signal">$</span> npm install {stack.map((s) => s.toLowerCase()).join(' ')}
                            </p>
                            <button type="button" onClick={() => setStack([])} className="shrink-0 text-xs text-muted hover:text-fg">
                                reset
                            </button>
                        </div>
                        <p className="mt-1 text-muted">
                            added {stack.length} package{stack.length === 1 ? '' : 's'}
                        </p>
                        <AnimatePresence mode="wait">
                            {message && (
                                <motion.p
                                    key={message}
                                    initial={{ opacity: 0, y: 4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 0.25 }}
                                    className="mt-1 text-signal"
                                >
                                    {'// '}
                                    {message}
                                </motion.p>
                            )}
                        </AnimatePresence>
                    </>
                )}
            </div>
        </>
    );
}
