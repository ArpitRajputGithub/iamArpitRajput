// Server only: the last year of public GitHub contributions, read from the profile's contribution calendar
// (the HTML github.com itself shows; no token needed). Re-read once a day, like the pages (see layout.jsx).
// Returns null when GitHub can't be reached or the page changes shape; the graph then simply isn't drawn.
// ponytail: scrapes public HTML; move to the GraphQL API (needs a token) if GitHub changes the markup.
export async function getContributions(user) {
    try {
        const res = await fetch(`https://github.com/users/${user}/contributions`, { next: { revalidate: 86400 } });
        if (!res.ok) return null;
        const html = await res.text();
        // Each day is a <td data-date id> cell, and its count is in the <tool-tip for="that id"> text
        const dateOf = Object.fromEntries([...html.matchAll(/data-date="(\d{4}-\d{2}-\d{2})"[^>]*?id="([^"]+)"/g)].map(([, date, id]) => [id, date]));
        const days = [...html.matchAll(/<tool-tip[^>]*?for="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)]
            .map(([, id, text]) => ({ date: dateOf[id], count: Number(text.match(/^\d+/)?.[0] ?? 0) }))
            .filter((day) => day.date)
            .sort((a, b) => a.date.localeCompare(b.date));
        if (days.length < 300) return null;
        const total = Number(html.match(/([\d,]+)\s+contributions?\s+in the last year/)?.[1].replaceAll(',', ''));
        return { days, total: total || days.reduce((sum, day) => sum + day.count, 0) };
    } catch {
        return null;
    }
}
