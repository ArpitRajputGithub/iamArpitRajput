import Reveal from '../Reveal';
import { CountIn } from '../fx/Count';
import { ButtonLink, Section } from '../ui';
import { WhatsAppIcon } from '../icons';

// Leadership outside work
const milestones = [
    {
        date: '2025',
        title: 'Best Coordinator Award',
        description: 'Awarded by Guru Gobind Singh Indraprastha University for leadership and event organisation.',
    },
    {
        date: '2024 – 2025',
        title: 'Mentored junior developers',
        description: 'Mentored 100+ junior developers in university coding classes and helped lead a 50+ member hackathon development team.',
    },
];

const photos = ['/codegeeks/1.jpg', '/codegeeks/2-fixed.jpg', '/codegeeks/3.jpg', '/codegeeks/4.jpg'];

// ponytail: each row is the photo list rotated by one, not Math.random(). A random order differs between
// the server and the browser, which caused React's hydration warning and made the photos jump on load.
const rows = [0, 1, 2].map((r) => [...photos.slice(r), ...photos.slice(0, r)]);

export default function Community() {
    return (
        <Section id="community" index={5} name="community" meta="co-founder" title="Codegeeks Community">
            <Reveal className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="max-w-md text-muted">
                    Co-founder of <strong className="text-fg">Codegeeks</strong>, a thriving coding community where
                    developers connect, learn, and build together.
                </p>
                <ButtonLink href="https://whatsapp.com/channel/0029Vb6t1WcDZ4LUSuMSo62S" variant="secondary" className="self-start sm:self-auto">
                    <WhatsAppIcon size={16} /> Join Now
                </ButtonLink>
            </Reveal>

            <Reveal as="ul" index={1} className="mt-8 border-t border-line">
                {milestones.map((m) => (
                    <li key={m.title} className="grid gap-1 border-b border-line py-4 sm:grid-cols-[7rem_1fr] sm:gap-4">
                        <span className="pt-0.5 font-mono text-xs text-muted">{m.date}</span>
                        <div>
                            <p className="font-bold">{m.title}</p>
                            <p className="mt-1 text-muted">
                                <CountIn>{m.description}</CountIn>
                            </p>
                        </div>
                    </li>
                ))}
            </Reveal>

            {/* Decorative tilted photo marquee. Pauses on hover; stops for visitors who prefer reduced motion. */}
            <Reveal
                index={2}
                aria-hidden="true"
                className="marquee -mx-6 mt-8 overflow-hidden py-12 [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)] [perspective:1500px]"
            >
                <div className="flex flex-col gap-4 [transform:rotateX(35deg)_rotateZ(-20deg)]">
                    {rows.map((row, r) => (
                        <div
                            key={r}
                            className="marquee-track flex w-max gap-4"
                            style={{ '--marquee-duration': `${30 + r * 5}s`, '--marquee-direction': r % 2 ? 'reverse' : 'normal' }}
                        >
                            {/* Two identical halves, so sliding by -50% loops seamlessly */}
                            {[...row, ...row, ...row, ...row].map((src, i) => (
                                <img
                                    key={i}
                                    src={src}
                                    alt=""
                                    width={240}
                                    height={170}
                                    loading="lazy"
                                    decoding="async"
                                    className="h-[170px] w-[240px] shrink-0 rounded-xl border border-line object-cover"
                                />
                            ))}
                        </div>
                    ))}
                </div>
            </Reveal>
        </Section>
    );
}
