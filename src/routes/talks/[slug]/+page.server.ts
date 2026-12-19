import { error } from '@sveltejs/kit';
import { existsSync } from 'node:fs';
import { dev } from '$app/environment';
import { talks } from '$lib/server/talks';
import type { EntryGenerator, PageServerLoad } from './$types';

// Drafts show under `npm run dev` only; the build leaves them out.
const visible = () => talks.filter((t) => dev || !t.draft);

export const entries: EntryGenerator = () => visible().map((t) => ({ slug: t.slug }));

export const load: PageServerLoad = ({ params }) => {
	const talk = visible().find((t) => t.slug === params.slug);
	if (!talk) error(404, 'No such talk');

	const pages = talk.pages.map((page) => {
		const file = `talks/${talk.slug}/${page.id.replace(':', '-')}.jpg`;
		return { ...page, image: existsSync(`static/${file}`) ? `/${file}` : null };
	});

	return { talk: { ...talk, pages } };
};
