// Project briefs are markdown files in src/projects/, named with the project's
// slug from projects.json. The title comes from Notion, so a file's own "# "
// line is left off the page. So are <!-- NOTES -->, though anyone can still
// read those in the file on GitHub.
//
// The site shares the project, not the grading. A "How it's graded" section
// and a "Fourteen points." line stay in the file for class and off the page.

import { marked } from 'marked';
import projects from '$lib/data/projects.json';

const files = import.meta.glob('/src/projects/*.md', {
	query: '?raw',
	import: 'default',
	eager: true
}) as Record<string, string>;

const known = new Set(projects.map((p) => p.slug));

function withoutGrading(md: string) {
	let cut = 0; // heading level of the grading section being skipped
	return md
		.split('\n')
		.filter((line) => {
			const heading = line.match(/^(#+) (.*)/);
			if (heading) {
				const level = heading[1].length;
				if (cut && level <= cut) cut = 0;
				if (!cut && /^how (it.s graded|the project itself is judged)$/i.test(heading[2].trim())) cut = level;
			}
			return !cut;
		})
		.join('\n')
		.replace(/^(.*?)(?:Graded once, at the end of term\. )?\b[A-Z][a-z]+(?:-[a-z]+)? points\.$/gm, '$1');
}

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
	// breaks: single line breaks in a file show on the page.
	briefs.set(slug, marked.parse(withoutGrading(words), { async: false, gfm: true, breaks: true }));
}
