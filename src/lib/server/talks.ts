// Talk pages are plain text files in src/talks/, one "## <figma node id>" block
// per slide. scripts/talk.mjs adds slides; the words are edited by hand.

export type Slide = {
	id: string;
	text: string[];
	credit: string[];
	alt: string | null;
};

export type Talk = {
	slug: string;
	title: string;
	at: string | null;
	date: string | null;
	row: string | null;
	slides: string | null;
	draft: boolean;
	intro: string[];
	pages: Slide[];
};

const files = import.meta.glob('/src/talks/*.md', {
	query: '?raw',
	import: 'default',
	eager: true
}) as Record<string, string>;

const paragraphs = (s: string) =>
	s
		.split(/\n\s*\n/)
		.map((p) => p.trim())
		.filter(Boolean);

function parse(path: string, raw: string): Talk {
	const slug = path.split('/').pop()!.replace(/\.md$/, '');
	const match = raw.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
	if (!match) throw new Error(`${path}: missing the --- header`);

	const head: Record<string, string> = {};
	for (const line of match[1].split('\n')) {
		const colon = line.indexOf(':');
		if (colon > 0) head[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
	}

	const [intro, ...blocks] = match[2].split(/^## /m);
	const pages: Slide[] = [];
	for (const block of blocks) {
		const [first, ...rest] = block.split('\n');
		let lines = rest;
		if (lines.some((l) => l.trim() === 'Skip')) continue;

		const tagged = (tag: string) =>
			lines.filter((l) => l.startsWith(tag)).map((l) => l.slice(tag.length).trim());
		const credit = tagged('Credit:');
		const alt = tagged('Alt:')[0] ?? null;
		lines = lines.filter((l) => !l.startsWith('Credit:') && !l.startsWith('Alt:'));

		pages.push({ id: first.trim(), text: paragraphs(lines.join('\n')), credit, alt });
	}

	return {
		slug,
		title: head.title || slug,
		at: head.at || null,
		date: head.date || null,
		row: head.row || null,
		slides: head.slides || null,
		draft: head.draft === 'true',
		intro: paragraphs(intro),
		pages
	};
}

export const talks: Talk[] = Object.entries(files).map(([path, raw]) => parse(path, raw));
