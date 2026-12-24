import './globals.css';
import { ViewTransition } from 'react';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import MotionProvider from '@/components/MotionProvider';
import CommandPalette from '@/components/CommandPalette';
import SpotlightTracker from '@/components/fx/SpotlightTracker';

// Re-render pages once a day, so build-time values (a running role's tenure, the footer year) stay current
export const revalidate = 86400;

export const metadata = {
    metadataBase: new URL('https://arpitrajput.xyz'),
    title: {
        default: 'Arpit Rajput - Software Engineer @Vaatun',
        template: '%s · Arpit Rajput', // sub-pages set their own title, e.g. "For Recruiters · Arpit Rajput"
    },
    description: 'Software engineer at Vaatun, building AI-native software for insurance brokers. Full stack across TypeScript, React, Node.js, Python, PostgreSQL and Kubernetes.',
    keywords: ['Arpit Rajput', 'software engineer', 'full stack developer', 'Next.js', 'React', 'Node.js', 'NestJS', 'FastAPI', 'portfolio'],
    authors: [{ name: 'Arpit Rajput' }],
    icons: {
        icon: '/favicon.png',
        shortcut: '/favicon.png',
        apple: '/favicon.png',
    },
    openGraph: {
        title: 'Arpit Rajput - Software Engineer @Vaatun',
        description: 'Portfolio, projects, experience, and proof of work from Arpit Rajput.',
        siteName: 'Arpit Rajput',
        images: [
            {
                url: '/me.jpg',
                width: 719,
                height: 719,
                alt: 'Arpit Rajput',
            },
        ],
        type: 'website',
    },
    twitter: {
        card: 'summary', // the share image is square, so the small card fits it
        title: 'Arpit Rajput - Software Engineer @Vaatun',
        description: 'Full stack software engineer building products across insurance, fintech, healthcare and communities.',
        images: ['/me.jpg'],
    },
};

export default function RootLayout({ children }) {
    return (
        <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
            <head>
                <script
                    dangerouslySetInnerHTML={{
                        __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('theme');
                  if (theme === 'dark' || (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                    document.documentElement.setAttribute('data-theme', 'dark');
                    document.documentElement.classList.add('dark');
                  }
                } catch (e) {}
              })();
            `,
                    }}
                />
                {/* Without JavaScript: show scroll-in sections and highlighter strokes, and drop the dot canvases (and boxes around them), which would stay empty */}
                <noscript dangerouslySetInnerHTML={{ __html: '<style>[data-reveal]{opacity:1!important;transform:none!important}canvas,[data-js-only]{display:none}.mark{background-size:100% .4em!important}</style>' }} />
            </head>
            <body>
                <MotionProvider>
                    <a href="#main" className="skip-link">
                        Skip to content
                    </a>
                    <Nav />
                    {/* The frame lines (components/Rule.jsx) are screen-wide; clipping here, not on <body>, stops
                        them from ever scrolling the page sideways (body's overflow passes to the viewport, which
                        can still be scrolled by script or focus) */}
                    <div className="overflow-x-clip">
                        {/* One reading column with dashed edges, carried over from the original site */}
                        <div className="mx-auto max-w-3xl px-6 sm:border-x sm:border-dashed sm:border-line-strong">
                            {/* Page changes cross-fade instead of blinking (View Transitions API) */}
                            <ViewTransition>
                                <main id="main" tabIndex={-1} className="outline-none">
                                    {children}
                                </main>
                            </ViewTransition>
                            <Footer />
                        </div>
                    </div>
                    <CommandPalette />
                    <SpotlightTracker />
                </MotionProvider>
            </body>
        </html>
    );
}
