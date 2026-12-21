import teaching from '$lib/data/teaching.json';

export const REPO = 'https://github.com/bjornmeansbear/teaching-site';
export const EMAIL = 'wjerkshop@pm.me';

const classes = new Map(teaching.map((c) => [c.id, c]));

// "Graphic Design 3 (Fall 2014, Fall 2013)": one entry per course, its terms
// together, newest first.
export const taughtIn = (ids: string[]) => {
	const terms = new Map<string, string[]>();
	for (const id of ids) {
		const c = classes.get(id);
		if (!c?.title) continue;
		const term = [c.season, c.year].filter(Boolean).join(' ');
		terms.set(c.title, [...(terms.get(c.title) ?? []), term]);
	}
	return [...terms].map(([title, when]) => `${title} (${when.join(', ')})`).join('; ');
};
