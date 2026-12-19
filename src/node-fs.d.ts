// The one Node call the site makes, at build time (talk pages look for slide images).
// Declared here to avoid adding @types/node for it.
declare module 'node:fs' {
	export function existsSync(path: string): boolean;
}
