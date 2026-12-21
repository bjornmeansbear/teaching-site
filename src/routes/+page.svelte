<script lang="ts">
	import { shortDay } from '$lib/date';
	import teaching from '$lib/data/teaching.json';

	let { data } = $props();

	type Named = { name: string | null; website?: string | null };
	type Item = {
		id: string;
		title: string | null;
		code: string | null;
		type: string | null;
		appointment: string | null;
		level: string[];
		season: string | null;
		year: number | null;
		date: { start: string; end: string | null } | null;
		sections: number | null;
		oneLiner: string | null;
		link: string | null;
		slides: string | null;
		at: Named[];
		with: Named[];
		invitedBy: Named[];
		projects: { title: string; slug: string }[];
	};

	// Already sorted newest first by the sync script.
	const items = teaching as Item[];

	const pages = $derived(new Map(data.pages));
	const briefs = $derived(new Set(data.briefs));

	const years = items.map((i) => i.year).filter((y): y is number => y !== null);

	const levels: Record<string, string> = { Undergraduate: 'undergrad', Graduate: 'grad' };
	const type = (i: Item) => {
		const who = i.level.map((l) => levels[l] ?? l.toLowerCase()).join(', ');
		return `${i.type ?? 'Other'}${who ? ` (${who})` : ''}`;
	};

	const when = (i: Item) => {
		if (!i.date) return [i.year, i.season].filter(Boolean).join(' ');
		const { start, end } = i.date;
		return `${start.slice(0, 4)} ${shortDay(start)}${end ? `–${shortDay(end)}` : ''}`;
	};
</script>

<svelte:head>
	<title>Teaching Archive — Kristian Bjørnard</title>
	<meta name="description" content="Courses, workshops, lectures and crits taught by Kristian Bjørnard." />
</svelte:head>

{#snippet named(list: Named[])}
	{#each list as who, i (i)}{#if i}{', '}{/if}{#if who.website}<a href={who.website}>{who.name}</a
			>{:else}{who.name}{/if}{/each}
{/snippet}

<header class="mb-4 border-b-2 border-border pb-4">
	<h1 class="m-0 text-base">
		A mostly comprehensive teaching and presenting record of <a href="https://kristian.bjornard.com/">Kristian Bjørnard</a>
		(<a href="mailto:wjerkshop@pm.me">email</a>,
		<a href="https://www.instagram.com/bjornmeansbear">Instagram</a>,
		<a href="https://github.com/bjornmeansbear">GitHub</a>){#if years.length}, {Math.min(...years)} to {Math.max(
				...years
			)}{/if}.
	</h1>
	<p class="m-0"><a href="/projects/">All the projects and assignments, A to Z</a></p>
</header>

<main>
	{#if !items.length}
		<p>Nothing published yet. Mark rows Public in Notion, then run <code>npm run sync</code>.</p>
	{:else}
		<!-- A table on wide screens, stacked rows on narrow ones. The roles keep
		     it a table for screen readers when the display changes. -->
		<!-- svelte-ignore a11y_no_redundant_roles -->
		<table role="table" class="block w-full text-left text-sm desktop:table">
			<caption class="sr-only">Teaching record, newest first</caption>
			<thead role="rowgroup" class="sr-only desktop:not-sr-only desktop:table-header-group">
				<tr role="row">
					{#each ['Type', 'When', 'Code', 'Title', 'As', 'At'] as heading (heading)}
						<th role="columnheader" scope="col" class="border-b border-border py-1 pr-4 align-bottom"
							>{heading}</th
						>
					{/each}
				</tr>
			</thead>
			<tbody role="rowgroup" class="block desktop:table-row-group">
				{#each items as item, i (item.id)}
					<tr
						role="row"
						class="flex flex-wrap gap-x-3 border-b border-border py-2 desktop:table-row desktop:py-0 desktop:*:py-1 desktop:*:align-top desktop:*:not-last:pr-4 {items[
							i + 1
						]?.year === item.year
							? 'desktop:border-b-0'
							: ''}"
					>
						<td role="cell" class="text-text-muted"
							>{type(item)}</td
						>
						<td role="cell" class="text-text-muted desktop:whitespace-nowrap">
							{#if item.date}<time datetime={item.date.start}>{when(item)}</time>{:else}{when(item)}{/if}
						</td>
						<td role="cell" class="text-text-muted desktop:whitespace-nowrap max-desktop:empty:hidden"
							>{item.code}</td
						>
						<td role="cell" class="-order-1 basis-full text-base desktop:text-sm">
							{#if item.link}<a href={item.link}>{item.title}</a>{:else}{item.title}{/if}
							{#if item.sections && item.sections > 1}
								<span class="text-text-muted">({item.sections} sections)</span>
							{/if}
							{#if pages.has(item.id)}
								· <a href={pages.get(item.id)} aria-label="Slides and text: {item.title}">Slides and text</a>
							{/if}
							{#if item.slides}
								· <a href={item.slides} aria-label="Slides: {item.title}">Slides</a>
							{/if}
							{#if item.with.length}<span class="text-text-muted">· With {@render named(item.with)}</span>{/if}
							{#if item.invitedBy.length}<span class="text-text-muted">· Invited by {@render named(item.invitedBy)}</span>{/if}
							{#if item.oneLiner}<p class="m-0 text-text-muted">{item.oneLiner}</p>{/if}
							{#if item.projects.length}
								<ul class="mt-1 mb-1 list-none p-0 pl-3 text-sm" aria-label="Projects in {item.title}">
									{#each item.projects as project (project.slug)}
										<li><a href={briefs.has(project.slug) ? `/projects/${project.slug}/` : `/projects/#${project.slug}`}>{project.title}</a></li>
									{/each}
								</ul>
							{/if}
						</td>
						<td role="cell" class="text-text-muted max-desktop:empty:hidden"
							>{item.appointment}</td
						>
						<td role="cell" class="basis-full"
							>{@render named(item.at)}</td
						>
					</tr>
				{/each}
			</tbody>
		</table>
	{/if}
</main>

<footer class="mt-8 text-sm text-text-muted">
	<p class="m-0">
		Elsewhere: <a href="https://a.wjerk.shop/">Wjerk studio</a> ·
		<a href="https://bjornpaedia.wjerk.shop/">Writing</a> ·
		<a href="https://library.wjerk.shop/">Library</a> ·
		<a href="https://3p.wjerk.shop/">People Processing Plastic</a> ·
		<a href="https://github.com/bjornmeansbear/lectureScripts">Lecture scripts</a> ·
		<a href="https://archive.wjerk.shop/">Archive</a>
	</p>
	<p class="m-0">
		Kept in Notion, built with SvelteKit, set in your system’s own typeface. The list is also
		<a href="https://github.com/bjornmeansbear/teaching-site/blob/main/src/lib/data/teaching.json"
			>a plain JSON file</a
		>. The site’s code is
		<a href="https://github.com/bjornmeansbear/teaching-site">AGPL-3.0</a>.
	</p>
	<p class="mt-2 mb-0 max-w-tablet text-text-muted">
		Everything written by <em>me</em> on this page, any detail pages, and in the external linked
		pages is licensed under
		<a rel="license" href="https://creativecommons.org/licenses/by-sa/4.0/"
			>Creative Commons Attribution-ShareAlike 4.0 International</a
		>. You don’t need to ask permission to use it, but please give credit! And share your work too!
		Free as in freedom: libre, not just gratis. <em>A new design commons.</em>
	</p>
</footer>
