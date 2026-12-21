import { briefs } from '$lib/server/briefs';
import type { PageServerLoad } from './$types';

// Writes projects/index.html, so the list and the briefs share one folder.
export const trailingSlash = 'always';

export const load: PageServerLoad = () => ({ briefs: [...briefs.keys()] });
