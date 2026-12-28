'use client';

import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useRouter } from 'next/navigation';
import { email, pages, socials } from '@/lib/site';
import { SECRETS, getFound, onUnlock, unlock } from '@/lib/secrets';
import { toggleTheme } from './ThemeToggle';
import { SearchIcon } from './icons';

const sections = ['Projects', 'Skills', 'Experience', 'Reading', 'Community', 'Contact'];
const WELCOME = [{ kind: 'out', text: 'arpit-sh 1.0 · type `help` to see what this can do' }];

const downloadResume = () => Object.assign(document.createElement('a'), { href: '/downloads/resume.pdf', download: '' }).click();

// The site search: a tab docked to the bottom edge of the screen. Clicking it, `/` or ⌘K / Ctrl+K widens the tab into
// the search field and raises the results above it (the motion is CSS: .notch in globals.css). Esc, tabbing out or
// clicking the dimmed page closes it. Typing ">" turns the same box into a small terminal (one of the site's secrets).
export default function CommandPalette() {
    const notchRef = useRef(null);
    const rowRef = useRef(null);
    const tabRef = useRef(null);
    const inputRef = useRef(null);
    const isOpen = useRef(false); // read by the global key handler and blur, which outlive a render
    const listRef = useRef(null);
    const outputRef = useRef(null);
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [entering, setEntering] = useState(false); // just opened: the rows rise in one by one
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

    // Terminal commands. Each returns lines to print; `then` runs after the search closes (for navigation).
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
        if (result.close) close(!result.then); // focus goes back to the tab unless the command goes somewhere
        result.then?.();
    };

    const openSearch = () => {
        if (isOpen.current) return inputRef.current?.focus();
        isOpen.current = true;
        flushSync(() => {
            setQuery('');
            setActive(0);
            setOpen(true);
            setEntering(true);
        });
        inputRef.current?.focus(); // still inside the click, so phones raise the keyboard
    };
    const close = (returnFocus = true) => {
        if (!isOpen.current) return;
        isOpen.current = false;
        flushSync(() => {
            setOpen(false);
            setEntering(false);
        });
        if (returnFocus) tabRef.current?.focus();
    };
    // Jumps and page links move the reader on; for everything else focus goes back to the tab
    const run = (command) => {
        close(!['Jump to', 'Pages'].includes(command.group));
        command.run();
    };

    useEffect(() => {
        const onKey = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                isOpen.current ? close() : openSearch();
            } else if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.target.closest?.('input, textarea, select, [contenteditable]')) {
                e.preventDefault();
                openSearch();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    // The closed tab's width, so its width can animate to the open one (CSS can't animate from "auto")
    useEffect(() => {
        const fit = () => notchRef.current.style.setProperty('--closed', `${rowRef.current.offsetWidth}px`);
        const observer = new ResizeObserver(fit); // reports once right away, and again when the font arrives
        observer.observe(rowRef.current);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        if (!entering) return;
        const id = setTimeout(() => setEntering(false), 800); // the last staggered row lands at ~790ms
        return () => clearTimeout(id);
    }, [entering]);

    // Secrets found while the search is open would toast over its results (SecretsChip holds back), so print them here
    useEffect(
        () =>
            onUnlock((id, count) => {
                if (!isOpen.current) return;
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
        if (!results.length) return;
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
        // Focus leaving the search (Tab, or a click on the dimmed page) closes it. The tab button's own blur doesn't
        // count: it fires when the button turns inert on opening. Esc closes from anywhere inside (the field or the
        // terminal output); the on-call drill sees it was handled and keeps running.
        // A press anywhere else inside (rows, icon, padding, key hints) keeps focus in the field, which also keeps
        // Safari, where buttons don't take focus on click, from reading the press as focus leaving.
        <div
            data-js-only
            onBlur={(e) => e.target !== tabRef.current && !e.currentTarget.contains(e.relatedTarget) && close(false)}
            onKeyDown={(e) => {
                if (e.key !== 'Escape' || !isOpen.current) return;
                e.preventDefault();
                close();
            }}
            onMouseDown={(e) => !e.target.closest('input, #palette-terminal') && e.preventDefault()}
        >
            <div aria-hidden="true" data-open={open || undefined} className="notch-backdrop" onClick={() => close(false)} />

            <div data-open={open || undefined} data-entering={entering || undefined} className="notch-panel">
                {isTerminal ? (
                    <div
                        ref={outputRef}
                        id="palette-terminal"
                        role="log"
                        aria-live="polite"
                        tabIndex={-1} // clicking the output (to select text) keeps the search open
                        className="h-[min(50vh,320px)] overflow-y-auto px-4 py-3 font-mono text-xs leading-relaxed whitespace-pre-wrap outline-none"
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
                    <ul
                        ref={listRef}
                        id="palette-results"
                        role="listbox"
                        aria-label="Results"
                        tabIndex={-1} // a scrollable list is a Tab stop in Chrome; arrows move through it instead
                        className="min-h-0 flex-1 overflow-y-auto p-2"
                    >
                        {results.length === 0 && (
                            <li className="px-3 py-6 text-center text-sm text-muted">
                                No results for “{query}”. Type <kbd className="kbd">&gt;</kbd> to open the terminal.
                            </li>
                        )}
                        {results.map((c, i) => {
                            const heading = c.group !== lastGroup ? (lastGroup = c.group) : null;
                            return (
                                <li key={`${c.group}-${c.label}`} role="none" style={{ '--i': Math.min(i, 14) }}>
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
                                        className="group flex w-full items-center justify-between gap-4 rounded-lg px-3 py-2 text-left text-sm aria-selected:bg-fg/7 pointer-coarse:min-h-11"
                                    >
                                        <span>{c.label}</span>
                                        <span className="truncate font-mono text-xs text-muted group-aria-selected:text-signal">{c.hint}</span>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                )}

                <div className="flex gap-4 border-t border-line px-4 py-2.5 font-mono text-[11px] text-muted pointer-coarse:hidden">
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
            </div>

            <div ref={notchRef} data-open={open || undefined} className="notch">
                <div ref={rowRef} inert={open} className="notch-row">
                    <button
                        ref={tabRef}
                        type="button"
                        onClick={openSearch}
                        aria-label="Search the site"
                        aria-keyshortcuts="/"
                        className="flex h-7 items-center gap-2 rounded-lg pr-1 pl-2 font-mono text-xs transition duration-150 ease-smooth hover:bg-white/12 active:scale-95 pointer-coarse:h-10 pointer-coarse:px-3"
                    >
                        <SearchIcon size={14} className="text-signal" />
                        search
                        <kbd className="kbd">/</kbd>
                    </button>
                </div>
                <div inert={!open} className="notch-field">
                    {isTerminal ? (
                        <span aria-hidden="true" className="shrink-0 font-mono text-sm text-signal">
                            $
                        </span>
                    ) : (
                        <SearchIcon size={14} className="shrink-0 text-signal" />
                    )}
                    <input
                        ref={inputRef}
                        value={query}
                        onChange={(e) => {
                            setQuery(e.target.value);
                            setActive(0);
                            if (e.target.value.startsWith('>')) unlock('terminal'); // finding the terminal is a secret in itself
                        }}
                        onKeyDown={onKeyDown}
                        placeholder="Search the site…"
                        aria-label={isTerminal ? 'Terminal' : 'Search the site'}
                        role="combobox"
                        aria-expanded={open}
                        aria-controls={isTerminal ? 'palette-terminal' : 'palette-results'}
                        aria-activedescendant={!isTerminal && results[active] ? `palette-${active}` : undefined}
                        autoComplete="off"
                        spellCheck={false}
                        autoCapitalize="off"
                        className={`h-7 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-white/50 focus-visible:outline-none pointer-coarse:h-10 pointer-coarse:text-base ${isTerminal ? 'font-mono' : ''}`}
                    />
                    <button
                        type="button"
                        onClick={() => close()}
                        aria-label="Close search"
                        className="flex rounded-lg p-1 transition duration-150 ease-smooth hover:bg-white/12"
                    >
                        <kbd className="kbd">esc</kbd>
                    </button>
                </div>
            </div>

            {/* Small confirmation, e.g. after copying the email */}
            <p role="status" className={`toast ${toast ? 'toast-show' : ''}`}>
                {toast}
            </p>
        </div>
    );
}
