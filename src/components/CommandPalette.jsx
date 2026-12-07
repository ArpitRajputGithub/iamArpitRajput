'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { email, pages, socials } from '@/lib/site';
import { SECRETS, getFound, onUnlock, unlock } from '@/lib/secrets';
import { toggleTheme } from './ThemeToggle';
import { SearchIcon } from './icons';

const sections = ['Projects', 'Skills', 'Experience', 'Reading', 'Community', 'Contact'];
const WELCOME = [{ kind: 'out', text: 'arpit-sh 1.0 · type `help` to see what this can do' }];

const downloadResume = () => Object.assign(document.createElement('a'), { href: '/downloads/resume.pdf', download: '' }).click();

// ⌘K / Ctrl+K anywhere (or the search button in the nav) opens a quick-jump menu.
// Typing ">" turns the same box into a small terminal (one of the site's hidden secrets).
// Built on the native <dialog>: focus trapping, Esc to close and the backdrop come from the browser.
export default function CommandPalette() {
    const dialogRef = useRef(null);
    const listRef = useRef(null);
    const outputRef = useRef(null);
    const router = useRouter();
    const [query, setQuery] = useState('');
    const [active, setActive] = useState(0);
    const [toast, setToast] = useState('');
    const [lines, setLines] = useState(WELCOME);
    const [history, setHistory] = useState([]);
    const [historyIndex, setHistoryIndex] = useState(-1);

    const isTerminal = query.startsWith('>');

    const goToSection = (id) => {
        if (location.pathname === '/') document.getElementById(id)?.scrollIntoView(); // CSS scroll-behavior decides: smooth, or instant with reduced motion
        else router.push(`/#${id}`);
    };
    const notify = (text) => {
        setToast(text);
        setTimeout(() => setToast(''), 1800);
    };

    const commands = [
        ...sections.map((s) => ({ group: 'Jump to', label: s, hint: '#', run: () => goToSection(s.toLowerCase()) })),
        ...pages.map((p) => ({ group: 'Pages', label: p.title, hint: p.badge, keywords: p.keywords, run: () => router.push(p.href) })),
        {
            group: 'Actions',
            label: 'Copy email address',
            hint: email,
            run: () => navigator.clipboard.writeText(email).then(() => notify('Email copied')),
        },
        { group: 'Actions', label: 'Toggle dark mode', hint: 'theme', run: () => toggleTheme() },
        { group: 'Actions', label: 'Download résumé', hint: 'PDF', keywords: 'cv', run: downloadResume },
        ...socials.map((s) => ({ group: 'Elsewhere', label: s.label, hint: '↗', run: () => window.open(s.href, '_blank', 'noopener') })),
    ];
    // Accents don't count, so "resume" finds "résumé"
    const plain = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const q = plain(query.trim());
    const results = isTerminal ? [] : commands.filter((c) => plain(`${c.group} ${c.label} ${c.hint} ${c.keywords ?? ''}`).includes(q));

    // Terminal commands. Each returns lines to print; `then` runs after the palette closes (for navigation).
    const terminal = {
        help: () => ({
            out: [
                'whoami        who is this guy',
                'ls            what is on this site',
                'cd <section>  jump to a section (cd projects)',
                'cat resume    download my résumé',
                'open <site>   github · linkedin · x',
                'oncall        simulate an incident (good luck)',
                'secrets       what you have found so far',
                'uptime · date · theme · echo · ping · clear · exit',
            ],
        }),
        whoami: () => ({ out: ['arpit rajput · software engineer at vaatun', 'co-founder of codegeeks · building backends from india'] }),
        ls: () => ({ out: [sections.map((s) => `${s.toLowerCase()}/`).join('  '), pages.map((p) => p.href.slice(1)).join('  ')] }),
        cd: (arg) => {
            const id = arg.replace(/\/$/, '').toLowerCase();
            if (sections.some((s) => s.toLowerCase() === id)) return { close: true, then: () => goToSection(id) };
            const page = pages.find((p) => p.href.slice(1) === id);
            if (page) return { close: true, then: () => router.push(page.href) };
            return { out: [`cd: no such section: ${arg || '(nothing)'}`] };
        },
        cat: (arg) => (/^resume(\.pdf)?$/.test(arg) ? { out: ['downloading resume.pdf…'], then: downloadResume } : { out: [`cat: ${arg || '(nothing)'}: no such file`] }),
        open: (arg) => {
            const site = arg && socials.find((s) => s.icon === arg.toLowerCase() || s.label.toLowerCase().startsWith(arg.toLowerCase()));
            return site ? { out: [`opening ${site.label}…`], then: () => window.open(site.href, '_blank', 'noopener') } : { out: ['open: try github, linkedin or x'] };
        },
        oncall: () => ({ close: true, then: () => window.dispatchEvent(new Event('oncall:start')) }),
        secrets: () => {
            const found = getFound();
            return { out: [`${found.length}/${SECRETS.length} found`, ...SECRETS.map((s) => (found.includes(s.id) ? `  ✓ ${s.label}` : '  ○ ???'))] };
        },
        uptime: () => ({ out: ['up since dec 2024 (first production deploy)'] }),
        date: () => ({ out: [new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }) + ' IST'] }),
        theme: () => ({ out: ['switching theme…'], then: () => toggleTheme() }),
        echo: (arg) => ({ out: [arg] }),
        ping: () => ({ out: ['pong'] }),
        npm: (arg) =>
            arg.startsWith('install') || arg.startsWith('i ')
                ? { out: ['the real npm lives in the skills section. click packages to install them ↓'], close: true, then: () => goToSection('skills') }
                : { out: ['npm: try `npm install`'] },
        vim: () => ({ out: ["you're in vim now. nobody knows how to leave.", '(hint: type :q)'] }),
        ':q': () => ({ close: true }),
        exit: () => ({ close: true }),
        clear: () => ({ clear: true }),
        sudo: (arg) => {
            unlock('sudo');
            if (/^rm\s+-rf/.test(arg)) return { out: ['nice try. production is read-only for visitors.', 'this incident will be reported. 🥚'] };
            if (/^make\s+(me\s+)?(coffee|a sandwich|tea)/.test(arg)) return { out: ['okay. brewing…', 'done. (it is virtual. sorry.)'] };
            return { out: ['visitor is not in the sudoers file. this incident will be reported. 🥚'] };
        },
    };

    const execute = (input) => {
        const [name, ...rest] = input.trim().split(/\s+/);
        const arg = rest.join(' ');
        if (!name) return;
        const result = terminal[name] ? terminal[name](arg) : { out: [`command not found: ${name}. try \`help\``] };
        setHistory((h) => [input, ...h]);
        setHistoryIndex(-1);
        if (result.clear) setLines([]);
        else setLines((l) => [...l, { kind: 'cmd', text: input }, ...(result.out ?? []).map((text) => ({ kind: 'out', text }))]);
        setQuery('>');
        if (result.close) close();
        result.then?.();
    };

    const open = () => {
        setQuery('');
        setActive(0);
        dialogRef.current?.showModal();
    };
    const close = () => dialogRef.current?.close();
    const run = (command) => {
        close();
        command?.run();
    };

    useEffect(() => {
        const onKey = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                dialogRef.current?.open ? close() : open();
            }
        };
        window.addEventListener('keydown', onKey);
        window.addEventListener('open-command-palette', open);
        return () => {
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('open-command-palette', open);
        };
    }, []);

    // Secrets found while the palette is open would toast behind its backdrop, so print them here instead
    useEffect(
        () =>
            onUnlock((id, count) => {
                if (!dialogRef.current?.open) return;
                const secret = SECRETS.find((s) => s.id === id);
                setLines((l) => [...l, { kind: 'out', text: `🥚 secret found: ${secret.label} (${count}/${SECRETS.length})` }]);
            }),
        []
    );

    // Keep the highlighted row visible while arrowing through a long list, and the terminal scrolled to the end
    useEffect(() => {
        listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
    }, [active]);
    useEffect(() => {
        outputRef.current?.scrollTo({ top: outputRef.current.scrollHeight });
    }, [lines]);

    const onKeyDown = (e) => {
        if (isTerminal) {
            if (e.key === 'Enter') {
                e.preventDefault();
                execute(query.slice(1));
            } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                // Walk back through earlier commands, like a shell
                e.preventDefault();
                const next = Math.max(-1, Math.min(history.length - 1, historyIndex + (e.key === 'ArrowUp' ? 1 : -1)));
                setHistoryIndex(next);
                setQuery(`>${next === -1 ? '' : history[next]}`);
            }
            return;
        }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            const step = e.key === 'ArrowDown' ? 1 : -1;
            setActive((i) => (i + step + results.length) % results.length);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            run(results[active]);
        }
    };

    let lastGroup = null;
    return (
        <>
            <dialog
                ref={dialogRef}
                aria-label={isTerminal ? 'Terminal' : 'Command menu'}
                className="palette"
                onClick={(e) => e.target === dialogRef.current && close()} // click on the backdrop
            >
                <div className="flex items-center gap-3 border-b border-line px-4">
                    {isTerminal ? (
                        <span aria-hidden="true" className="shrink-0 font-mono text-sm text-signal">
                            $
                        </span>
                    ) : (
                        <SearchIcon size={16} className="shrink-0 text-muted" />
                    )}
                    <input
                        autoFocus
                        value={query}
                        onChange={(e) => {
                            setQuery(e.target.value);
                            setActive(0);
                            if (e.target.value.startsWith('>')) unlock('terminal'); // finding the terminal is a secret in itself
                        }}
                        onKeyDown={onKeyDown}
                        placeholder="Jump to a section, page or action…"
                        role="combobox"
                        aria-expanded="true"
                        aria-controls={isTerminal ? 'palette-terminal' : 'palette-results'}
                        aria-activedescendant={!isTerminal && results[active] ? `palette-${active}` : undefined}
                        spellCheck={false}
                        autoCapitalize="off"
                        className={`h-13 w-full bg-transparent text-base outline-none placeholder:text-muted focus-visible:outline-none ${isTerminal ? 'font-mono text-sm' : ''}`}
                    />
                    <kbd className="kbd">esc</kbd>
                </div>

                {isTerminal ? (
                    <div
                        ref={outputRef}
                        id="palette-terminal"
                        role="log"
                        aria-live="polite"
                        className="h-[min(50vh,320px)] overflow-y-auto px-4 py-3 font-mono text-xs leading-relaxed whitespace-pre-wrap"
                    >
                        {lines.map((line, i) =>
                            line.kind === 'cmd' ? (
                                <p key={i} className="mt-2 first:mt-0">
                                    <span className="text-signal">visitor@arpit</span>
                                    <span className="text-muted">:~$ </span>
                                    {line.text}
                                </p>
                            ) : (
                                <p key={i} className="text-muted">
                                    {line.text}
                                </p>
                            )
                        )}
                    </div>
                ) : (
                    <ul ref={listRef} id="palette-results" role="listbox" className="max-h-[min(60vh,420px)] overflow-y-auto p-2">
                        {results.length === 0 && (
                            <li className="px-3 py-6 text-center text-sm text-muted">
                                No results for “{query}”. Type <kbd className="kbd">&gt;</kbd> to open the terminal.
                            </li>
                        )}
                        {results.map((c, i) => {
                            const heading = c.group !== lastGroup ? (lastGroup = c.group) : null;
                            return (
                                <li key={`${c.group}-${c.label}`} role="none">
                                    {heading && (
                                        <p className="px-3 pt-3 pb-1 font-mono text-[11px] uppercase tracking-[0.08em] text-muted">{heading}</p>
                                    )}
                                    <button
                                        id={`palette-${i}`}
                                        role="option"
                                        tabIndex={-1} // arrow keys move through the list; Tab leaves it
                                        aria-selected={i === active}
                                        onMouseMove={() => setActive(i)}
                                        onClick={() => run(c)}
                                        className="flex w-full items-center justify-between gap-4 rounded-lg px-3 py-2.5 text-left text-sm aria-selected:bg-surface"
                                    >
                                        <span>{c.label}</span>
                                        <span className="truncate font-mono text-xs text-muted">{c.hint}</span>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                )}

                <div className="flex gap-4 border-t border-line px-4 py-2.5 font-mono text-[11px] text-muted">
                    {isTerminal ? (
                        <>
                            <span>
                                <kbd className="kbd">↵</kbd> run
                            </span>
                            <span>
                                <kbd className="kbd">↑</kbd> history
                            </span>
                        </>
                    ) : (
                        <>
                            <span>
                                <kbd className="kbd">↑</kbd> <kbd className="kbd">↓</kbd> move
                            </span>
                            <span>
                                <kbd className="kbd">↵</kbd> open
                            </span>
                            <span className="ml-auto">
                                <kbd className="kbd">&gt;</kbd> terminal
                            </span>
                        </>
                    )}
                </div>
            </dialog>

            {/* Small confirmation, e.g. after copying the email */}
            <p role="status" className={`toast ${toast ? 'toast-show' : ''}`}>
                {toast}
            </p>
        </>
    );
}
