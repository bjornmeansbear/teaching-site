// Project briefs are markdown files in src/projects/, named with the project's
// slug from projects.json. The title comes from Notion, so a file's own "# "
// line is left off the page. So are <!-- NOTES -->, though anyone can still
// read those in the file on GitHub.

import { marked } from 'marked';
import projects from '$lib/data/projects.json';

const files = import.meta.glob('/src/projects/*.md', {
	query: '?raw',
	import: 'default',
	eager: true
}) as Record<string, string>;

const known = new Set(projects.map((p) => p.slug));

export const briefs = new Map<string, string>();
for (const [path, raw] of Object.entries(files)) {
	const slug = path.split('/').pop()!.replace(/\.md$/, '');
	if (!known.has(slug)) {
		console.warn(`${path} has no page: no project on the site has the slug "${slug}".`);
		continue;
	}
	const words = raw
		.replace(/\r\n/g, '\n')
		.replace(/<!--[\s\S]*?-->/g, '')
		.trim()
		.replace(/^# .*\n/, '');
	// breaks: a rubric's lines (2, 1, 0) each stay on their own line.
	briefs.set(slug, marked.parse(words, { async: false, gfm: true, breaks: true }));
}
