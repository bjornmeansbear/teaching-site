<script lang="ts">
	import projects from '$lib/data/projects.json';
	import { EMAIL, REPO, taughtIn } from '$lib/projects';

	let { data } = $props();
	const briefs = $derived(new Set(data.briefs));

	const suggest = (p: { title: string; slug: string }) =>
		`${REPO}/issues/new?${new URLSearchParams({
			title: `Project: ${p.title}`,
			body: `About https://teaching.kristianbjornard.com/projects/#${p.slug}\n\nWhat I'd change, or what happened when I taught it:\n\n`
		})}`;
</script>

<svelte:head>
	<title>Projects and Assignments — Kristian Bjørnard</title>
	<meta
		name="description"
		content="Design projects and assignments by Kristian Bjørnard, free to use, change and share."
	/>
</svelte:head>

<header class="mb-4 border-b-2 border-border pb-4">
	<p class="m-0 text-sm"><a href="/">Teaching</a></p>
	<h1 class="m-0">Projects and assignments</h1>
	<p class="mt-3 mb-0 max-w-tablet">
		These are {projects.length} projects I’ve written for my classes. Use them, change them, and teach
		them. They’re licensed
		<a rel="license" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>, so give
		credit and share your version the same way.
	</p>
	<p class="mt-3 mb-0 max-w-tablet">
		Every project here is a remix of the assignments, books and work that came before it. When I know
		where one started, I’ll name the source and link to it. I’m still adding these. If you recognize
		something and I haven’t given credit, <a href="mailto:{EMAIL}?subject=A%20missing%20credit"
			>tell me</a
		>.
	</p>
	<p class="mt-3 mb-0 max-w-tablet">
		If you teach one, tell me what you changed and what your students made. Use “Suggest a change” on
		any project (it needs a GitHub account), or <a href="mailto:{EMAIL}?subject=Your%20projects"
			>email me</a
		>. If you want a brief that isn’t linked here yet, ask me for it.
	</p>
</header>

<main>
	<ul class="m-0 list-none p-0">
		{#each projects as project (project.id)}
			<li id={project.slug} class="scroll-mt-4 border-b border-border py-2 target:border-l-4 target:pl-3">
				<h2 class="m-0 text-base">
					{#if briefs.has(project.slug)}<a href="/projects/{project.slug}/">{project.title}</a
						>{:else}{project.title}{/if}
				</h2>
				{#if project.aka}<p class="m-0 text-sm text-text-muted">{project.aka}</p>{/if}
				{#if project.with}<p class="m-0 text-sm">Written with {project.with}</p>{/if}
				{#if project.classes.length}
					<p class="m-0 text-sm text-text-muted">{taughtIn(project.classes)}</p>
				{/if}
				<p class="m-0 flex flex-wrap gap-x-3 text-sm">
					{#if project.brief && !briefs.has(project.slug)}<a href={project.brief} aria-label="Brief: {project.title}">Brief</a>{/if}
					{#if project.arena}<a href={project.arena} aria-label="References on Are.na: {project.title}"
							>References on Are.na</a
						>{/if}
					<a href={suggest(project)} aria-label="Suggest a change: {project.title}">Suggest a change</a>
				</p>
			</li>
		{/each}
	</ul>
</main>
