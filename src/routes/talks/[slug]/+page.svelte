<script lang="ts">
	let { data } = $props();
	const talk = $derived(data.talk);

	// Split a paragraph into plain text, bare links and *italics*.
	const parts = (s: string) =>
		s.split(/(https?:\/\/[^\s)]+|\*[^*\n]+\*)/).map((value, i) => ({
			value,
			link: i % 2 === 1 && value.startsWith('http'),
			em: i % 2 === 1 && value.startsWith('*')
		}));
	const host = (url: string) => new URL(url).hostname.replace(/^www\./, '');

	// Name the tool the deck lives in, wherever that is.
	const tools: Record<string, string> = {
		'figma.com': 'Figma',
		'canva.com': 'Canva',
		'design.penpot.app': 'Penpot',
		'docs.google.com': 'Google Slides'
	};

	const date = $derived(
		talk.date
			? new Date(`${talk.date}T12:00:00Z`).toLocaleDateString('en-US', {
					dateStyle: 'long',
					timeZone: 'UTC'
				})
			: null
	);
</script>

<svelte:head>
	<title>{talk.title} — Kristian Bjørnard</title>
	{#if talk.draft}<meta name="robots" content="noindex" />{/if}
</svelte:head>

{#snippet linked(s: string)}
	{#each parts(s) as part, i (i)}
		{#if part.link}<a href={part.value} class="break-words">{host(part.value)}</a
			>{:else if part.em}<em>{part.value.slice(1, -1)}</em>{:else}{part.value}{/if}
	{/each}
{/snippet}

<!-- Wider than the rest of the site: the slides need the room. -->
<div class="relative left-1/2 w-[min(100vw-3rem,75rem)] -translate-x-1/2">
	<header class="mb-8 border-b-2 border-border pb-4">
		<p class="m-0 text-sm"><a href="/">Teaching</a></p>
		<h1 class="m-0">{talk.title}</h1>
		<p class="m-0 text-text-muted">
			{['Kristian Bjørnard', talk.at, date].filter(Boolean).join(' · ')}
		</p>
		{#if talk.slides}<p class="m-0 text-sm"><a href={talk.slides}>Slides{tools[host(talk.slides)] ? ` in ${tools[host(talk.slides)]}` : ''}</a
				></p>{/if}
		{#if talk.draft}<p class="m-0 text-sm">Draft: not in the published build.</p>{/if}
		{#each talk.intro as p, i (i)}<p>{@render linked(p)}</p>{/each}
	</header>

	<ol class="m-0 list-none p-0">
		{#each talk.pages as page, i (page.id)}
			<li
				id="slide-{i + 1}"
				class="grid gap-4 border-b border-border py-6 desktop:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
			>
				<div>
					{#if page.image}
						<a href={page.image} aria-label="Slide {i + 1}, full size">
							<img
								src={page.image}
								alt={page.alt ?? `Slide ${i + 1}${page.text[0] ? `: ${page.text[0]}` : ''}`}
								width="1280"
								height="720"
								loading={i < 3 ? 'eager' : 'lazy'}
								class="block h-auto w-full border border-border"
							/>
						</a>
					{:else}
						<p class="m-0 flex aspect-video items-center justify-center border border-border">
							No image yet
						</p>
					{/if}
				</div>
				<div>
					<p class="m-0 text-sm text-text-muted">
						<a href="#slide-{i + 1}">{i + 1} of {talk.pages.length}</a>
					</p>
					{#each page.text as p, n (n)}
						{#if p.startsWith('### ')}
							<h2 class="mt-2 mb-0 text-md">{@render linked(p.slice(4))}</h2>
						{:else}
							<p class="mt-2 mb-0">{@render linked(p)}</p>
						{/if}
					{/each}
					{#each page.credit as c, n (n)}
						<p class="mt-4 mb-0 text-xs text-text-muted">{@render linked(c)}</p>
					{/each}
				</div>
			</li>
		{/each}
	</ol>
</div>
