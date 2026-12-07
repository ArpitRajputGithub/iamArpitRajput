'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';
import { email } from '@/lib/site';
import { PAGE_COUNT, SECRETS, onUnlock, recordVisit, useSecrets } from '@/lib/secrets';

const total = SECRETS.length;

// 🥚 n/7 in the nav, shown once the first secret is found. Opens a list of what's found and hints for the rest.
// Also announces each new find, and invites the visitor to say hi once they've found everything.
export default function SecretsChip() {
    const found = useSecrets();
    const pathname = usePathname();
    const [toast, setToast] = useState(null);
    const [pagesSeen, setPagesSeen] = useState(0);

    // Listen before recording the visit below: on a direct page load the visit itself can unlock a secret
    useEffect(
        () =>
            onUnlock((id, count) => {
                // While a dialog (the ⌘K terminal) is open the toast would sit behind its backdrop; the terminal prints it instead.
                // The "found everything" card still shows, since it carries the say-hi link.
                if (document.querySelector('dialog[open]') && count < total) return;
                const secret = SECRETS.find((s) => s.id === id);
                setToast({ label: secret.label, count, done: count >= total });
            }),
        []
    );

    useEffect(() => {
        setPagesSeen(recordVisit(pathname));
    }, [pathname]);

    // Normal finds fade out by themselves; the "found everything" card stays until closed
    useEffect(() => {
        if (!toast || toast.done) return;
        const id = setTimeout(() => setToast(null), 2600);
        return () => clearTimeout(id);
    }, [toast]);

    const done = found.length >= total;
    const sayHi = `mailto:${email}?subject=${encodeURIComponent(`I found all ${total} secrets on your site 🥚`)}`;

    return (
        <>
            {found.length > 0 && (
                <button
                    type="button"
                    popoverTarget="secrets-panel"
                    aria-label={`Secrets found: ${found.length} of ${total}`}
                    className="flex h-9 items-center gap-1.5 rounded-full border border-line px-2.5 font-mono text-xs text-muted transition-colors duration-150 hover:border-line-strong hover:text-fg"
                >
                    <span aria-hidden="true">🥚</span>
                    <span className={done ? 'text-signal' : undefined}>
                        {found.length}/{total}
                    </span>
                </button>
            )}

            <div id="secrets-panel" popover="auto" className="secrets-panel">
                <p className="font-mono text-xs tracking-[0.08em] text-muted uppercase">
                    Secrets · {found.length}/{total}
                </p>
                <ul className="mt-3 space-y-2.5 text-sm">
                    {SECRETS.map((s) => {
                        const isFound = found.includes(s.id);
                        return (
                            <li key={s.id} className="flex items-start gap-2.5">
                                <span aria-hidden="true" className={`mt-0.5 font-mono text-xs ${isFound ? 'text-signal' : 'text-line-strong'}`}>
                                    {isFound ? '✓' : '○'}
                                </span>
                                <span>
                                    <span className={isFound ? 'text-fg' : 'text-muted'}>{isFound ? s.label : '???'}</span>
                                    {!isFound && (
                                        <span className="block text-xs text-muted">
                                            {s.hint}
                                            {s.id === 'explorer' && ` (${pagesSeen}/${PAGE_COUNT} so far)`}
                                        </span>
                                    )}
                                </span>
                            </li>
                        );
                    })}
                </ul>
                {done && (
                    <a href={sayHi} className="mt-4 block rounded-lg border border-signal/40 bg-signal/10 px-3 py-2 text-sm text-fg">
                        You found everything. Say hi? →
                    </a>
                )}
            </div>

            {/* Portal to <body>: the sticky header's backdrop blur would otherwise pin this "fixed" toast to the header */}
            {toast &&
                createPortal(
                    <div role="status" className="secret-toast">
                        {toast.done ? (
                            <>
                                <p>
                                    🥚 <strong>All {total} secrets found.</strong> You'd be fun to work with.
                                </p>
                                <div className="mt-2 flex gap-2">
                                    <a href={sayHi} className="rounded-full bg-fg px-3 py-1 text-xs font-medium text-bg">
                                        Say hi →
                                    </a>
                                    <button type="button" onClick={() => setToast(null)} className="rounded-full border border-line px-3 py-1 text-xs">
                                        close
                                    </button>
                                </div>
                            </>
                        ) : (
                            <p>
                                🥚 Secret found: <strong>{toast.label}</strong>{' '}
                                <span className="font-mono text-xs text-muted">
                                    {toast.count}/{total}
                                </span>
                            </p>
                        )}
                    </div>,
                    document.body
                )}
        </>
    );
}
