// Hand-run sync: Notion -> src/lib/data/teaching.json and projects.json.
// Run with `npm run sync` (reads NOTION_TOKEN from .env). The site build never
// talks to Notion; it only reads the JSON these write, which gets committed.
//
// Privacy rules, enforced here and nowhere else:
//   - Only Teaching rows with Visibility = Public are written.
//   - Notes fields are never read into the output.
//   - A person or organization (At / With / Invited by) is named only if its
//     People & Organizations row has "OK to name" checked; otherwise dropped.
//   - A course project is included only if it is mine ("Written by" is blank),
//     or I co-wrote it and "Co-writer said yes" is checked,
//     is not an "Idea", and is not tagged "Check before reuse".
//   - A project names a class only if that class is itself Public.
//   - Briefs behind a login (Canvas, a private repo) are left out, not linked.

import { writeFile } from 'node:fs/promises';

const TOKEN = process.env.NOTION_TOKEN;
if (!TOKEN) {
	console.error('NOTION_TOKEN is missing. Copy .env.example to .env and fill it in.');
	process.exit(1);
}

const TEACHING_DS = '41855aa2-8d71-81b9-8e62-000b26ef320e';
const PROJECTS_DS = '55255565-5ec9-40da-b464-06f32559b0cb';
const OUT = new URL('../src/lib/data/teaching.json', import.meta.url);
const PROJECTS_OUT = new URL('../src/lib/data/projects.json', import.meta.url);

// Addresses a visitor can't open. Take a line out if that changes.
const NOT_PUBLIC = [
	'https://mica.instructure.com/',
	'https://github.com/bjornmeansbear/syllabibuilder/'
];
const API = 'https://api.notion.com/v1';
const HEADERS = {
	Authorization: `Bearer ${TOKEN}`,
	'Notion-Version': '2025-09-03',
	'Content-Type': 'application/json'
};

async function notion(path, body) {
	const res = await fetch(`${API}${path}`, {
		method: body ? 'POST' : 'GET',
		headers: HEADERS,
		body: body ? JSON.stringify(body) : undefined
	});
	if (res.status === 429) {
		await new Promise((r) => setTimeout(r, 1000));
		return notion(path, body);
	}
	if (!res.ok) throw new Error(`${res.status} ${path}: ${await res.text()}`);
	return res.json();
}

async function queryAll(dataSourceId, filter) {
	const rows = [];
	let cursor;
	do {
		const page = await notion(`/data_sources/${dataSourceId}/query`, {
			filter,
			start_cursor: cursor,
			page_size: 100
		});
		rows.push(...page.results);
		cursor = page.has_more ? page.next_cursor : undefined;
	} while (cursor);
	return rows;
}

// Property readers
const text = (p) => (p?.rich_text ?? p?.title ?? []).map((t) => t.plain_text).join('').trim() || null;
const select = (p) => p?.select?.name ?? null;
const multi = (p) => (p?.multi_select ?? []).map((o) => o.name);
const num = (p) => p?.number ?? null;
const url = (p) => p?.url ?? null;
const date = (p) => (p?.date ? { start: p.date.start, end: p.date.end } : null);
const relIds = (p) => (p?.relation ?? []).map((r) => r.id);
const titleOf = (page) => {
	const prop = Object.values(page.properties).find((p) => p.type === 'title');
	return text(prop);
};

// Linked pages are fetched once each and cached.
const pageCache = new Map();
async function getPage(id) {
	if (!pageCache.has(id)) pageCache.set(id, notion(`/pages/${id}`));
	return pageCache.get(id);
}

async function namedPeople(ids) {
	const out = [];
	for (const id of ids) {
		const p = await getPage(id);
		if (p.properties['OK to name']?.checkbox) {
			out.push({ name: titleOf(p), website: url(p.properties.Website) });
		}
	}
	return out;
}

const slugify = (s) =>
	s
		.normalize('NFKD')
		.replace(/[^\x00-\x7f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');

// Co-written: my name is in "Written by", and everyone else in it agreed.
const sharedByAll = (p) =>
	/Bj[øo]rnard/.test(text(p['Written by']) ?? '') && p['Co-writer said yes']?.checkbox === true;
const coWriters = (p) =>
	(text(p['Written by']) ?? '')
		.split(/\s*(?:&|,|\band\b)\s*/)
		.filter((name) => name && !/Bj[øo]rnard/.test(name))
		.join(' and ') || null;

const openLink = (link) =>
	link && !NOT_PUBLIC.some((start) => link.toLowerCase().startsWith(start)) ? link : null;

const rows = await queryAll(TEACHING_DS, {
	property: 'Visibility',
	select: { equals: 'Public' }
});

const items = [];
for (const row of rows) {
	const p = row.properties;
	items.push({
		id: row.id,
		title: text(p.Title),
		code: text(p.Code),
		type: select(p.Type),
		role: select(p.Role),
		appointment: select(p.Appointment),
		level: multi(p.Level),
		season: select(p.Season),
		year: num(p.Year),
		date: date(p.Date),
		sections: num(p.Sections),
		oneLiner: text(p['One-liner']),
		link: url(p.Link),
		slides: url(p.Slides),
		at: await namedPeople(relIds(p.At)),
		with: await namedPeople(relIds(p.With)),
		invitedBy: await namedPeople(relIds(p['Invited by'])),
		projects: []
	});
}

const seasonOrder = { Winter: 0, Spring: 1, Summer: 2, Fall: 3 };
items.sort(
	(a, b) =>
		(b.year ?? 0) - (a.year ?? 0) ||
		(seasonOrder[b.season] ?? -1) - (seasonOrder[a.season] ?? -1) ||
		(a.title ?? '').localeCompare(b.title ?? '')
);

// Course projects, A to Z, each with its public classes (newest first).
const classOrder = new Map(items.map((item, i) => [item.id, i]));
const projects = (await queryAll(PROJECTS_DS))
	.filter(
		({ properties: p }) =>
			titleOf({ properties: p }) &&
			(!text(p['Written by']) || sharedByAll(p)) &&
			!p.Idea?.checkbox &&
			!multi(p.Tags).includes('Check before reuse')
	)
	.map((row) => {
		const p = row.properties;
		const title = titleOf(row);
		return {
			id: row.id,
			slug: slugify(title),
			title,
			aka: text(p.AKA),
			with: coWriters(p),
			brief: openLink(url(p.Source)),
			arena: url(p['Are.na']),
			classes: relIds(p['Taught in'])
				.filter((id) => classOrder.has(id))
				.sort((a, b) => classOrder.get(a) - classOrder.get(b))
		};
	})
	.sort((a, b) => (a.slug < b.slug ? -1 : 1));

// The slug is the project's address on /projects, so two can't share one.
const slugs = new Set();
for (const project of projects) {
	if (slugs.has(project.slug)) {
		throw new Error(`Two course projects are both called "${project.title}". Rename one in Notion.`);
	}
	slugs.add(project.slug);
	for (const id of project.classes) {
		items[classOrder.get(id)].projects.push({ title: project.title, slug: project.slug });
	}
}

await writeFile(PROJECTS_OUT, JSON.stringify(projects, null, '\t') + '\n');
await writeFile(OUT, JSON.stringify(items, null, '\t') + '\n');
console.log(`Wrote ${items.length} public rows and ${projects.length} projects to src/lib/data/`);
