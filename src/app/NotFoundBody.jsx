'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { pages } from '@/lib/site';
import Ridgeline from '@/components/fx/Ridgeline';

const FLATLINE = [{ label: '', days: Array.from({ length: 31 }, () => ({ date: '', count: 0 })) }]; // no signal at this address

// The body of the 404 page (see not-found.jsx). Answered like the rest of the site, as a request and its response,
// with an `ls` of what does exist. Prerendered once for every unknown URL, so the requested path is filled in after it loads.
export default function NotFoundBody() {
    const [path, setPath] = useState('');
    useEffect(() => setPath(location.pathname), []);
    return (
        <section className="pt-14 pb-20 sm:pt-20">
            <p className="font-mono text-xs text-muted">
                <span className="text-signal">GET</span> {path} <span className="text-danger">404</span> · not found
            </p>
            <h1 className="mt-6 text-5xl leading-none font-extrabold tracking-tight sm:text-7xl">Nothing lives here.</h1>
            <p className="mt-5 max-w-xl text-lg text-muted">The link may be old, or mistyped. Here is everything that does exist.</p>
            {/* A flatline: the home page's activity ridges, with nothing on this address */}
            <Ridgeline ridges={FLATLINE} reveal={false} className="mt-8 h-16 w-full" />

            <div className="mt-10 overflow-hidden rounded-xl border border-line bg-card font-mono text-sm">
                <p className="border-b border-line px-4 py-3 text-muted">
                    <span className="text-signal">$</span> ls /
                </p>
                <ul className="px-4 py-3">
                    {[{ href: '/', title: 'Home' }, ...pages].map((page) => (
                        <li key={page.href}>
                            <Link href={page.href} className="flex min-h-8 items-center gap-3 text-muted transition-colors duration-150 hover:text-fg">
                                <span className="w-28 shrink-0 text-fg">{page.href}</span>
                                <span className="truncate font-sans">{page.title}</span>
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
