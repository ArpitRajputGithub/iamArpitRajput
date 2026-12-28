import Reveal from '../Reveal';
import { Card, Section, SmartLink, Tag } from '../ui';
import { ArrowUpRightIcon } from '../icons';
import { socials } from '@/lib/site';

const github = socials.find((s) => s.icon === 'github').href;

// Each card opens the repo; `live` adds a link to the running site
const projects = [
    {
        title: 'kubectl-costwatch',
        description:
            'A kubectl plugin that shows which Kubernetes namespaces got more expensive since your last check, and why (replicas, memory, volumes). No backend, no agent, no cloud credentials. Accepted into the official krew plugin index: kubectl krew install costwatch.',
        tech: ['Go', 'Kubernetes', 'kubectl plugin', 'krew'],
        repo: `${github}/kubectl-costwatch`,
        live: 'https://arpitrajputgithub.github.io/kubectl-costwatch/',
    },
    {
        title: 'httpsdev',
        description:
            'Localhost with a working padlock: real browser-trusted HTTPS in front of any dev server, so service workers, OAuth callbacks, secure cookies and WebAuthn work locally. Hot reload, WebSockets and server-sent events pass straight through.',
        tech: ['Go', 'TLS', 'mkcert', 'Reverse proxy'],
        repo: `${github}/httpsdev`,
        live: 'https://httpsdev.pages.dev',
    },
    {
        title: 'Insurance Rater Agent',
        description:
            "Reads a scanned motor-policy PDF and finds the broker commission the insurer pays on each cover, own damage and third party, in that insurer's rate card, citing the exact cell. When the evidence doesn't support a rate, it says so instead of guessing.",
        tech: ['Python', 'OCR', 'FastAPI', 'Docker'],
        repo: `${github}/insurance-rater-agent`,
    },
    {
        title: 'CodeZen',
        description: 'Website for the CodeZen hackathon: a static Next.js site with the event details, and registration through Devfolio.',
        tech: ['Next.js', 'TypeScript', 'Tailwind CSS', 'Vercel'],
        repo: `${github}/CodeZen`,
        live: 'https://codezen-eight.vercel.app',
    },
    {
        title: 'LifeOS',
        description:
            'A local-first, Markdown-based AI agent that helps me understand, decide on and track life problems. It runs inside Claude Code or Codex, with commands to solve, decide, reflect and search past entries.',
        tech: ['Python', 'AI agent', 'Claude Code', 'Markdown'],
        repo: `${github}/LifeOS`,
    },
];

export default function Projects() {
    return (
        <Section id="projects" index={1} name="projects" meta={`${projects.length} shipped`} title="Proof of Work">
            <div className="grid gap-4">
                {projects.map((project, index) => (
                    <Reveal key={project.title} index={index}>
                        <Card href={project.repo} label={`${project.title} on GitHub`}>
                            <div className="flex items-start justify-between gap-4">
                                <h3 className="text-xl font-bold">{project.title}</h3>
                                <ArrowUpRightIcon
                                    size={18}
                                    className="mt-1 shrink-0 text-muted transition duration-150 ease-smooth group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-fg"
                                />
                            </div>
                            <p className="mt-2 max-w-[65ch] text-muted">{project.description}</p>
                            <div className="mt-4 flex flex-wrap gap-2">
                                {project.tech.map((tech) => (
                                    <Tag key={tech}>{tech}</Tag>
                                ))}
                            </div>
                            <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-muted">
                                <span>{project.repo.replace('https://', '')}</span>
                                {project.live && (
                                    <SmartLink href={project.live} className="relative z-10 text-signal underline-offset-4 hover:underline">
                                        {project.live.replace('https://', '').replace(/\/$/, '')} <span aria-hidden="true">↗</span>
                                    </SmartLink>
                                )}
                            </p>
                        </Card>
                    </Reveal>
                ))}
            </div>
        </Section>
    );
}
