// Site-wide content used in more than one place (hero, nav, footer, explore section).

export const email = 'work.arpitrajput@gmail.com';

export const socials = [
    { label: 'GitHub', href: 'https://github.com/ArpitRajputGithub', icon: 'github' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/arpit-rajput-831393213/', icon: 'linkedin' },
    { label: 'X / Twitter', href: 'https://x.com/arpitstwt', icon: 'x' },
];

export const pages = [
    {
        title: "Research I'm Exploring",
        description: "Papers I've read with summaries and my insights",
        badge: 'Learning',
        href: '/research',
    },
    {
        title: 'For Recruiters',
        description: 'Quick overview: availability, skills, and hiring info',
        badge: 'Hiring',
        keywords: 'hire job cv', // extra words the site search matches
        href: '/recruiters',
    },
    {
        title: 'Downloads',
        description: 'My résumé and engineering notes',
        badge: 'Resources',
        href: '/downloads',
    },
];

// Shown on the home-page bookshelf. `current` marks the book that's pulled out first.
// Covers are drawn with CSS from these colours (no cover images needed); each passes 4.5:1 with the cream title text.
// `spine` = shorter label for the spine.
export const books = [
    { title: 'Clean Code', author: 'Robert C. Martin', color: '#a4564a', current: false },
    { title: 'System Design Interview', spine: 'System Design', author: 'Alex Xu', color: '#48746a', current: false },
    { title: 'Designing Data-Intensive Applications', spine: 'Data-Intensive Apps', author: 'Martin Kleppmann', color: '#2f4a6d', current: true },
    { title: 'Atomic Habits', author: 'James Clear', color: '#87673d', current: false },
];

// Jobs, newest first: the Experience section, and the years of experience on /recruiters
export const experiences = [
    {
        title: 'Software Engineer',
        company: 'Vaatun',
        location: 'Gurugram, India',
        duration: 'Sep 2026 - Present',
        description: "Building Vantage, Vaatun's AI-native operating system for insurance brokers (TypeScript, React, Express, Prisma, PostgreSQL).",
        mark: 'AI-native operating system for insurance brokers', // the phrase in the description that gets the highlighter
        // Only work merged to Vantage's main branch; no client or internal tool names (the site is public)
        highlights: [
            "Built the platform that onboards new broker businesses: an application and review flow, automated provisioning of each tenant's database, Redis and domain, and sign-in with one Vaatun account across the apps",
            "Shipped the WhatsApp customer inbox: conversations with attachments and retention, assignment, opt-out, and the customer's policies and opportunities beside each chat",
            "Embedded a workflow-automation builder (built on open-source Activepieces) with 69 approved connectors, seven broker templates and the host app's theme",
            "Kept production steady: per-tenant database connections so reports don't block other work, queue recovery after Redis outages, compressed API responses, and a preview database for every pull request",
        ],
    },
    {
        title: 'Software Engineer Intern',
        company: '1Fi',
        location: 'Gurugram, India',
        duration: 'Jan 2026 - Sep 2026',
        description: 'Built backend services and internal tools for NBFC-backed loan management workflows.',
        highlights: [
            'Built backend services for a Loan Management System using NestJS, supporting loan creation, customer management, and loan-security assignment workflows',
            'Developed REST APIs for loan, customer, merchant, and admin modules with PostgreSQL data persistence and structured request validation',
            'Created a Next.js admin portal for internal teams to manage loans, merchants, customers, and operational workflows through a centralized dashboard',
            'Implemented secure authentication and authorization using Better Auth across protected APIs and admin-facing frontend routes',
            'Containerized services with Docker and deployed applications on Kubernetes using Deployments, Services, Ingress, ConfigMaps, and Secrets',
            'Automated build, test, and deployment workflows using GitHub Actions CI/CD, with tests written in Jest, Vitest, and Testing Library',
        ],
    },
    {
        title: 'Full Stack Developer',
        company: 'LabBuddy',
        location: 'Delhi, India',
        duration: 'Apr 2025 - Oct 2025',
        description: 'Developed secure RESTful APIs and real-time notification systems for patient and lab management workflows.',
        highlights: [
            'Developed secure RESTful APIs using Python (FastAPI) for patient and lab management workflows',
            'Implemented JWT-based authentication and authorization, reducing security vulnerabilities by 95%',
            'Integrated AWS S3 for storage and AWS SES for notifications, achieving 99.9% uptime',
            'Built asynchronous background tasks, improving system responsiveness and user experience by 60%',
            'Designed and deployed Firebase Cloud Messaging for real-time push notifications with a 98% delivery rate',
            'Collaborated with 8-member agile team in daily standups, sprint planning, and reviews',
        ],
    },
    {
        title: 'Full Stack Developer',
        company: 'Plunge',
        location: 'Delhi, India',
        duration: 'Dec 2024 - Apr 2025',
        description: 'Architected and developed social networking features using React Native and Node.js, enhancing user experience and system scalability.',
        highlights: [
            'Optimized API response times, cutting backend latency and improving engagement',
            'Implemented MongoDB schemas for efficient data retrieval, improving database query performance and application responsiveness',
            'Delivered 15+ features in agile sprints, collaborating with PMs and designers',
            'Conducted code reviews and mentored juniors, raising team coding standards',
        ],
    },
];

// "Jan 2026 - Present" → length in months, counted like LinkedIn (both end months included).
// "Present" is when the page renders; layout.jsx re-renders every page daily.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const toMonth = (text) => {
    if (text === 'Present') {
        const now = new Date();
        return now.getFullYear() * 12 + now.getMonth();
    }
    const [month, year] = text.split(' ');
    return Number(year) * 12 + MONTHS.indexOf(month);
};
export function monthsIn(duration) {
    const [from, to] = duration.split(' - ');
    return toMonth(to) - toMonth(from) + 1;
}
