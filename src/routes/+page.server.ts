import { dev } from '$app/environment';
import { briefs } from '$lib/server/briefs';
import { talks } from '$lib/server/talks';
import type { PageServerLoad } from './$types';

// Talk pages as [Teaching row, path] pairs. Read on the server, so the talk
// files (drafts included) never ship to the browser. Drafts link in dev only.
export const load: PageServerLoad = () => ({
	briefs: [...briefs.keys()],
	pages: talks
		.filter((t) => t.row && (dev || !t.draft))
		.map((t): [string, string] => [t.row!, `/talks/${t.slug}`])
});
