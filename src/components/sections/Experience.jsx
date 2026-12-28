import Reveal from '../Reveal';
import { CountIn } from '../fx/Count';
import Mark from '../fx/Mark';
import { Section } from '../ui';
import { experiences, monthsIn } from '@/lib/site';

function age(duration) {
    const months = monthsIn(duration);
    return months >= 12 ? `${Math.floor(months / 12)}y${months % 12 ? `${months % 12}mo` : ''}` : `${months}mo`;
}

// A role's summary, with its key phrase (`mark` in lib/site.js) under the highlighter
function Summary({ description, mark }) {
    const [before, ...after] = description.split(mark);
    if (!after.length) return description; // no key phrase, or it's no longer in the text
    return (
        <>
            {before}
            <Mark>{mark}</Mark>
            {after.join(mark)}
        </>
    );
}

// Experience as `kubectl get roles`: one row per job; open a row to "describe" it
export default function Experience() {
    return (
        <Section id="experience" index={3} name="experience" meta={`${experiences.length} roles`} title="Experience">
            <Reveal className="overflow-hidden rounded-xl border border-line bg-card font-mono text-xs sm:text-sm">
                <p className="border-b border-line px-4 py-3 text-muted">
                    <span className="text-signal">$</span> kubectl get roles -n career
                </p>
                <div className="grid grid-cols-[1fr_auto_3.5rem] gap-x-4 px-4 pt-3 pb-1 text-[11px] tracking-[0.08em] text-muted uppercase sm:grid-cols-[7rem_1fr_7.5rem_3.5rem]">
                    <span>Company</span>
                    <span className="hidden sm:block">Role</span>
                    <span>Status</span>
                    <span>Tenure</span>
                </div>
                {experiences.map((exp, index) => {
                    const running = exp.duration.endsWith('Present');
                    return (
                        <details key={exp.company} className="group border-t border-line first-of-type:border-t-0" open={index === 0}>
                            <summary className="grid cursor-pointer list-none grid-cols-[1fr_auto_3.5rem] items-center gap-x-4 px-4 py-3 transition-colors duration-150 hover:bg-surface sm:grid-cols-[7rem_1fr_7.5rem_3.5rem] [&::-webkit-details-marker]:hidden">
                                <span className="flex min-w-0 items-baseline gap-2 text-fg">
                                    <span className="text-muted transition-transform duration-150 group-open:rotate-90">›</span>
                                    <span className="min-w-0">
                                        {exp.company.toLowerCase()}
                                        {/* The Role column is hidden on phones, so the role sits under the company there */}
                                        <span className="block truncate text-[11px] text-muted sm:hidden">{exp.title}</span>
                                    </span>
                                </span>
                                <span className="hidden truncate text-muted sm:block">{exp.title}</span>
                                <span className={`flex items-center gap-1.5 ${running ? 'text-ok' : 'text-muted'}`}>
                                    <span className={`size-1.5 rounded-full ${running ? 'bg-ok' : 'bg-line-strong'}`} />
                                    {running ? 'Running' : 'Completed'}
                                </span>
                                <span className="text-muted">{age(exp.duration)}</span>
                            </summary>

                            {/* `kubectl describe`: the details of one role */}
                            <dl className="grid grid-cols-[6.5rem_1fr] gap-x-4 gap-y-1.5 border-t border-dashed border-line px-4 py-4 sm:pl-10">
                                <dt className="text-muted">Role</dt>
                                <dd className="font-sans text-sm text-fg">{exp.title}</dd>
                                <dt className="text-muted">Period</dt>
                                <dd className="font-sans text-sm">{exp.duration}</dd>
                                {exp.location && (
                                    <>
                                        <dt className="text-muted">Location</dt>
                                        <dd className="font-sans text-sm">{exp.location}</dd>
                                    </>
                                )}
                                {exp.description && (
                                    <>
                                        <dt className="text-muted">Summary</dt>
                                        <dd className="font-sans text-sm">
                                            <Summary {...exp} />
                                        </dd>
                                    </>
                                )}
                                {exp.highlights && (
                                    <>
                                        <dt className="text-muted">Highlights</dt>
                                        <dd>
                                            <ul className="list-disc space-y-1.5 pl-4 font-sans text-sm text-muted marker:text-signal">
                                                {exp.highlights.map((highlight) => (
                                                    <li key={highlight}>
                                                        <CountIn>{highlight}</CountIn>
                                                    </li>
                                                ))}
                                            </ul>
                                        </dd>
                                    </>
                                )}
                            </dl>
                        </details>
                    );
                })}
            </Reveal>
        </Section>
    );
}
