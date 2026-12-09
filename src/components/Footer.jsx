import Link from 'next/link';
import { email, pages, socials } from '@/lib/site';
import Reveal from './Reveal';
import OnCall from './OnCall';
import DitherField from './fx/DitherField';
import Rule from './Rule';
import { Eyebrow } from './ui';
import { MailIcon, socialIcons } from './icons';

// Taller on touch screens so each link is an easy tap; long text (the email) wraps instead of being cut off
const linkLook = 'inline-flex min-w-0 items-center gap-2 text-muted transition-colors duration-150 [overflow-wrap:anywhere] hover:text-fg pointer-coarse:min-h-8';

// When this version of the site went live: BUILT_AT and BUILT_FROM are stamped in at build time by next.config.js.
// A date rather than "N days ago", which would only be as fresh as the page's last daily re-render.
const deployed = new Date(process.env.BUILT_AT).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });

export default function Footer() {
    const commit = process.env.BUILT_FROM;
    const repo = `${socials.find((s) => s.icon === 'github').href}/iamArpitRajput`;

    return (
        <footer className="relative text-sm">
            <Rule scroll />
            <div className="grid gap-10 py-14 sm:grid-cols-2">
                {/* Hidden on pages that already show these links in their own Explore section (the home page): .footer-explore in globals.css */}
                <div className="footer-explore">
                    <Eyebrow>Explore</Eyebrow>
                    <ul className="mt-4 space-y-2">
                        {pages.map((page) => (
                            <li key={page.href}>
                                <Link href={page.href} className={linkLook}>
                                    {page.title}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>
                <div className="min-w-0">
                    <Eyebrow>Elsewhere</Eyebrow>
                    <ul className="mt-4 space-y-2">
                        {socials.map(({ label, href, icon }) => {
                            const Icon = socialIcons[icon];
                            return (
                                <li key={href}>
                                    <a href={href} target="_blank" rel="noopener noreferrer" className={linkLook}>
                                        <Icon size={14} /> {label}
                                    </a>
                                </li>
                            );
                        })}
                        <li>
                            <a href={`mailto:${email}`} className={linkLook}>
                                <MailIcon size={14} /> {email}
                            </a>
                        </li>
                    </ul>
                </div>
            </div>

            {/* The last word on every page, written as a doc comment: when this version went live, and from which commit */}
            <div className="relative">
                {/* Bare: the footer's own bands of dots sit just above and below */}
                <Rule dots={false} />
                <Reveal as="p" className="py-12 font-mono text-sm leading-relaxed whitespace-pre-wrap text-muted">
                    <span className="block text-signal">/**</span>
                    <span className="block"> * deployed {deployed}</span>
                    <span className="block">
                        {' '}* from{' '}
                        {commit ? (
                            <a href={`${repo}/commit/${commit}`} target="_blank" rel="noopener noreferrer" className="text-fg underline-offset-4 hover:underline">
                                {commit.slice(0, 7)}
                            </a>
                        ) : (
                            'a local build'
                        )}
                    </span>
                    <span className="block text-signal"> */</span>
                </Reveal>
            </div>

            {/* The noise floor: a band of drifting dots that the status bar sits on */}
            <div className="-mx-6">
                <DitherField dense="bottom" live className="h-12" />
            </div>

            {/* Editor-style status bar; its status is also the start button of the on-call game */}
            <div className="-mx-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line bg-card px-6 py-2 font-mono text-[11px] text-muted">
                <span className="flex items-center gap-4">
                    <OnCall />
                    <span className="hidden sm:inline">⎇ main</span>
                </span>
                <span>© {new Date().getFullYear()} arpit rajput</span>
            </div>
        </footer>
    );
}
