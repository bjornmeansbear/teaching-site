import { error } from '@sveltejs/kit';
import projects from '$lib/data/projects.json';
import { briefs } from '$lib/server/briefs';
import type { EntryGenerator, PageServerLoad } from './$types';

export const trailingSlash = 'always';

export const entries: EntryGenerator = () => [...briefs.keys()].map((slug) => ({ slug }));

export const load: PageServerLoad = ({ params }) => {
	const project = projects.find((p) => p.slug === params.slug);
	const brief = briefs.get(params.slug);
	if (!project || !brief) error(404, 'No such brief');
	return { project, brief };
};
