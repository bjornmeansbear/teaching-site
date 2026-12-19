<script lang="ts">
	import { longDate } from '$lib/date';

	let { data } = $props();
	const talk = $derived(data.talk);

	const host = (url: string) => new URL(url).hostname.replace(/^www\./, '');

	// Split a paragraph into plain text, [named links](url), bare links and
	// *italics*. Links and italics carry their insides, which can hold more.
	type Part = { text?: string; inner?: string; href?: string; em?: boolean };
	const parts = (s: string): Part[] =>
		s
			.split(/(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s)]+|\*[^*\n]+\*)/)
			.map((value, i) => {
				if (i % 2 === 0) return { text: value };
				if (value.startsWith('*')) return { em: true, inner: value.slice(1, -1) };
				const named = value.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
				return named ? { href: named[2], inner: named[1] } : { href: value, inner: host(value) };
			});
	// The words as they read on the page: no addresses, no asterisks.
	const plain = (s: string): string =>
		parts(s)
			.map((p) => (p.inner === undefined ? p.text : plain(p.inner)))
			.join('');

	// Name the tool the deck lives in, wherever that is.
	const tools: Record<string, string> = {
		'figma.com': 'Figma',
		'canva.com': 'Canva',
		'design.penpot.app': 'Penpot',
		'docs.google.com': 'Google Slides'
	};

	const date = $derived(talk.date ? longDate(talk.date) : null);

	// The words run on as one text; slides float in the margin beside them.
	// A passage is one slide's words plus any wordless slides that follow (or,
	// at the very start, come before) them. A "### " heading starts a section,
	// which is where text and slides line up again.
	type Slide = (typeof talk.pages)[number] & { n: number };
	type Passage = { text: string[]; slides: Slide[] };
	const long = (p: Passage) => p.text.map(plain).join(' ').length >= 300;

	const sections = $derived.by(() => {
		const passages: Passage[] = [];
		talk.pages.forEach((page, i) => {
			const slide = { ...page, n: i + 1 };
			const last = passages.at(-1);
			if (!last || (page.text.length && last.text.length)) {
				passages.push({ text: page.text, slides: [slide] });
			} else {
				if (page.text.length) last.text = page.text;
				last.slides.push(slide);
			}
		});

		// Neighbouring short passages share one group of slides, so a run of
		// one-line slides doesn't stretch the margin far past the words. The
		// cap keeps each group close to its own text.
		const out: Passage[][] = [];
		for (const passage of passages) {
			const heading = passage.text[0]?.startsWith('### ');
			if (!out.length || heading) out.push([]);
			const section = out.at(-1)!;
			const last = section.at(-1);
			if (last && !long(last) && !long(passage) && last.slides.length < 8) {
				last.text = [...last.text, ...passage.text];
				last.slides.push(...passage.slides);
			} else {
				section.push(passage);
			}
		}
		return out;
	});
</script>

<svelte:head>
	<title>{talk.title} — Kristian Bjørnard</title>
	{#if talk.draft}<meta name="robots" content="noindex" />{/if}
</svelte:head>

{#snippet linked(s: string)}
	{#each parts(s) as part, i (i)}
		{#if part.href}<a href={part.href} class="break-words">{@render linked(part.inner!)}</a
			>{:else if part.em}<em>{@render linked(part.inner!)}</em>{:else}{part.text}{/if}
	{/each}
{/snippet}

<header class="mb-8 border-b-2 border-border pb-4">
	<p class="m-0 text-sm"><a href="/">Teaching</a></p>
	<h1 class="m-0">{talk.title}</h1>
	<p class="m-0 text-text-muted">
		{['Kristian Bjørnard', talk.at, date].filter(Boolean).join(' · ')}
	</p>
	{#if talk.slides}<p class="m-0 text-sm">
			<a href={talk.slides}
				>Slides{tools[host(talk.slides)] ? ` in ${tools[host(talk.slides)]}` : ''}</a
			>
		</p>{/if}
	{#if talk.draft}<p class="m-0 text-sm">Draft: not in the published build.</p>{/if}
	{#each talk.intro as p, i (i)}<p class="max-w-tablet">{@render linked(p)}</p>{/each}
</header>

<main class="[--measure:38rem]">
	{#each sections as section, i (i)}
		<section class="flow-root {i ? 'mt-6 border-t border-border pt-4' : ''}">
			{#each section as passage (passage.slides[0].id)}
				<!-- Before its words, so they can wrap around it. -->
				<div
					class="mb-3 grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] content-start gap-2 desktop:float-right desktop:clear-right desktop:ml-8 desktop:w-[calc(100%-var(--measure)-3rem)]"
				>
					{#each passage.slides as slide, k (slide.id)}
						<!-- The slide beside a long passage is shown larger. -->
						<figure
							id="slide-{slide.n}"
							class="m-0 {!k && long(passage) ? 'col-span-full max-w-[22rem]' : ''}"
						>
							{#if slide.image}
								<a href={slide.image}>
									<img
										src={slide.image}
										alt={slide.alt ?? `Slide ${slide.n}`}
										width="1280"
										height="720"
										loading={slide.n < 4 ? 'eager' : 'lazy'}
										class="block h-auto w-full border border-border"
									/>
								</a>
							{:else}
								<p class="m-0 flex aspect-video items-center justify-center border border-border">
									No image yet
								</p>
							{/if}
							{#if slide.credit.length}
								<figcaption class="text-xs break-words text-text-muted">
									{#each slide.credit as c, k (k)}<p class="m-0">{@render linked(c)}</p>{/each}
								</figcaption>
							{/if}
						</figure>
					{/each}
				</div>
				{#each passage.text as p, n (n)}
					{#if p.startsWith('### ')}
						<h2 class="mt-0 mb-3 max-w-(--measure) text-lg">{@render linked(p.slice(4))}</h2>
					{:else}
						<p class="mt-0 mb-3 max-w-(--measure)">{@render linked(p)}</p>
					{/if}
				{/each}
			{/each}
		</section>
	{/each}
</main>
