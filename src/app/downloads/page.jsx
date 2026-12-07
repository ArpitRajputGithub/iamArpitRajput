import Reveal from '@/components/Reveal';
import { ListRow, PageHeader } from '@/components/ui';

export const metadata = {
    title: 'Downloads',
    description: 'My résumé and engineering notes.',
};

const downloadItems = [
    {
        title: 'Resume',
        description: 'My latest resume with work experience and skills',
        fileType: 'PDF',
        href: '/downloads/resume.pdf',
    },
    {
        title: 'Coding Notes',
        description: 'Personal engineering notes for backend, frontend, and deployment checklists',
        fileType: 'PDF',
        href: '/downloads/coding-notes.pdf',
    },
];

export default function DownloadsPage() {
    return (
        <div className="pb-20">
            <PageHeader href="/downloads" title="Downloads" />

            <div className="border-t border-line">
                {downloadItems.map((item, index) => (
                    <Reveal key={item.href} index={index} onLoad>
                        <ListRow href={item.href} title={item.title} meta={item.fileType} download>
                            {item.description}
                        </ListRow>
                    </Reveal>
                ))}
            </div>
        </div>
    );
}
