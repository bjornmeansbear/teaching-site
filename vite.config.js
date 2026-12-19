import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true)
			},
			// Fully prerendered: the build reads src/lib/data/*.json and never talks to Notion.
			adapter: adapter(),
			// Draft talks have no page in the build, which is not an error.
			prerender: { handleUnseenRoutes: 'ignore' }
		})
	]
});
