// Dates arrive as YYYY-MM-DD. Reading them at noon UTC keeps the day the same
// in every timezone.
const formatter = (options: Intl.DateTimeFormatOptions) => {
	const format = new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' });
	return (iso: string) => format.format(new Date(`${iso.slice(0, 10)}T12:00:00Z`));
};

export const shortDay = formatter({ month: 'short', day: 'numeric' });
export const longDate = formatter({ dateStyle: 'long' });
