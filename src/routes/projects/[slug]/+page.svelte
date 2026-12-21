<script lang="ts">
	import { EMAIL, REPO, taughtIn } from '$lib/projects';

	let { data } = $props();
	const project = $derived(data.project);
</script>

<svelte:head>
	<title>{project.title} — Kristian Bjørnard</title>
	<meta name="description" content="{project.title}: a project brief by Kristian Bjørnard, free to use, change and share." />
</svelte:head>

<header class="mb-6 border-b-2 border-border pb-4">
	<p class="m-0 text-sm"><a href="/">Teaching</a> / <a href="/projects/">Projects</a></p>
	<h1 class="m-0">{project.title}</h1>
	{#if project.with}<p class="m-0">Written with {project.with}</p>{/if}
	{#if project.classes.length}<p class="m-0 text-text-muted">{taughtIn(project.classes)}</p>{/if}
	{#if project.arena}<p class="m-0 text-sm"><a href={project.arena}>References on Are.na</a></p>{/if}
</header>

<main class="brief max-w-[38rem]">
	<!-- My own markdown from src/projects/, turned into HTML at build time. -->
	{@html data.brief}
</main>

<footer class="mt-8 max-w-[38rem] border-t-2 border-border pt-4">
	<p class="m-0">
		Use this, change it, and teach it. It’s licensed
		<a rel="license" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>, so give
		credit and share your version the same way.
	</p>
	<p class="mt-3 mb-0">
		<a href="{REPO}/edit/main/src/projects/{project.slug}.md">Suggest an edit on GitHub</a>, or
		<a href="mailto:{EMAIL}?subject={encodeURIComponent(project.title)}">email me</a> and tell me how it
		went.
	</p>
</footer>

<style>
	/* The brief arrives as plain HTML, so it's styled by element. */
	.brief :global(h2) {
		margin: 2.25rem 0 0.75rem;
		font-size: var(--text-lg);
		line-height: var(--leading-lg);
	}
	.brief :global(h3) {
		margin: 1.5rem 0 0.375rem;
		font-size: var(--text-base);
		line-height: var(--leading-base);
	}
	.brief :global(p),
	.brief :global(ul),
	.brief :global(ol) {
		margin: 0 0 0.75rem;
	}
	.brief :global(ul),
	.brief :global(ol) {
		padding-left: 1.5rem;
	}
	.brief :global(ul) {
		list-style: disc;
	}
	.brief :global(ol) {
		list-style: decimal;
	}
	.brief :global(li) {
		margin-bottom: 0.375rem;
	}
	.brief :global(hr) {
		margin: 1.5rem 0;
		border: 0;
		border-top: 1px solid var(--color-border);
	}
	.brief :global(a),
	.brief :global(code) {
		overflow-wrap: anywhere;
	}
</style>
