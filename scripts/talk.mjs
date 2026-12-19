// Slide deck -> talk page.
//   npm run talk -- <slug> "<figma link to the deck's page>"
//   npm run talk -- <slug> path/to/export.pdf   (Canva, Penpot, Google Slides, Keynote…)
//   npm run talk -- <slug>                      (reuses the Figma link in the talk file)
// Images are re-exported every run. In src/talks/<slug>.md only new slides are
// added, at the end; anything already written there is left alone.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const fail = (msg) => {
	console.error(msg);
	process.exit(1);
};

const [slug, source] = process.argv.slice(2);
if (!/^[a-z0-9-]+$/.test(slug ?? '')) fail('Usage: npm run talk -- <slug> <figma link | file.pdf>');

const file = `src/talks/${slug}.md`;
const dir = `static/talks/${slug}`;
let doc = existsSync(file) ? readFileSync(file, 'utf8') : null;
const input = source ?? doc?.match(/^slides:\s*(\S+)/m)?.[1];
if (!input) fail('Give a Figma link or a PDF; none is saved in the talk file.');

// Figma's JPGs are several times heavier than a page needs, and they live in git.
// sips ships with macOS; elsewhere the images just stay large.
function shrink(path) {
	try {
		execFileSync('sips', ['-s', 'formatOptions', '65', path, '--out', path], { stdio: 'ignore' });
	} catch {
		console.warn(`Could not compress ${path}`);
	}
}

// Each source returns its slides ({ id, words }) and a way to save their images.
function fromPdf(pdf) {
	if (!existsSync(pdf)) fail(`No file at ${pdf}`);
	const run = (cmd, ...args) => {
		try {
			return execFileSync(cmd, args, { encoding: 'utf8' });
		} catch (e) {
			fail(e.code === 'ENOENT' ? `${cmd} is missing: brew install poppler` : e.message);
		}
	};
	const count = Number(run('pdfinfo', pdf).match(/^Pages:\s+(\d+)/m)[1]);
	const slides = Array.from({ length: count }, (_, i) => ({
		id: `p${i + 1}`,
		words: run('pdftotext', '-f', `${i + 1}`, '-l', `${i + 1}`, pdf, '-')
			.split(/\n\s*\n/)
			.map((p) => p.replace(/\s+/g, ' ').trim())
			.filter(Boolean)
	}));
	return {
		title: slug,
		link: '',
		slides,
		async save(skip) {
			let saved = 0;
			for (const [i, s] of slides.entries()) {
				if (skip.has(s.id)) continue;
				saved++;
				run(
					'pdftoppm', '-jpeg', '-singlefile', '-f', `${i + 1}`, '-l', `${i + 1}`,
					'-scale-to-x', '1280', '-scale-to-y', '-1', '-jpegopt', 'quality=75', pdf, `${dir}/${s.id}`
				);
			}
			return saved;
		}
	};
}

async function fromFigma(link) {
	const key = link.match(/figma\.com\/(?:design|slides|file|proto)\/([0-9A-Za-z]{22,128})/)?.[1];
	if (!key) fail('Only Figma links can be read directly. Export anything else to PDF.');
	const node = new URL(link).searchParams.get('node-id')?.replace('-', ':');
	if (!node) fail('The link needs to point at one page of a file (it has no node-id).');

	const token = process.env.FIGMA_TOKEN;
	if (!token) fail('Add FIGMA_TOKEN=... to .env (Figma > Settings > Security, scope file_content:read).');
	const api = async (path) => {
		const res = await fetch(`https://api.figma.com/v1/${path}`, {
			headers: { 'X-Figma-Token': token }
		});
		if (!res.ok) fail(`Figma ${res.status}: ${(await res.text()).slice(0, 200)}`);
		return res.json();
	};

	const page = (await api(`files/${key}/nodes?ids=${node}`)).nodes[node]?.document;
	if (!page) fail(`No page ${node} in that file.`);

	// Slides are the wide, visible frames, read in rows: top to bottom, left to right.
	const box = (n) => n.absoluteBoundingBox ?? { x: 0, y: 0, width: 0 };
	const rows = [];
	for (const f of page.children
		.filter((n) => n.visible !== false && box(n).width >= 1000)
		.sort((a, b) => box(a).y - box(b).y)) {
		const row = rows.at(-1);
		if (row && box(f).y - box(row[0]).y <= 200) row.push(f);
		else rows.push([f]);
	}
	const slides = rows.flatMap((r) => r.sort((a, b) => box(a).x - box(b).x));

	function words(n, out = new Set()) {
		if (n.visible === false) return out;
		const s = n.type === 'TEXT' ? (n.characters ?? '').replace(/\s+/g, ' ').trim() : '';
		if (s) out.add(/^(TYPE|IMAGE):/.test(s) ? `Credit: ${s}` : s);
		for (const c of n.children ?? []) words(c, out);
		return out;
	}

	return {
		title: page.name,
		link,
		slides: slides.map((s) => ({ id: s.id, words: [...words(s)] })),
		async save(skip) {
			const wanted = slides.filter((s) => !skip.has(s.id));
			let saved = 0;
			for (let i = 0; i < wanted.length; i += 20) {
				const batch = wanted.slice(i, i + 20);
				// Every slide comes out 1280px wide.
				const scale = (1280 / box(batch[0]).width).toFixed(4);
				const ids = batch.map((s) => s.id).join(',');
				const { images } = await api(`images/${key}?ids=${ids}&format=jpg&scale=${scale}`);
				await Promise.all(
					batch.map(async (s) => {
						const res = images[s.id] && (await fetch(images[s.id]));
						if (!res?.ok) return console.warn(`No image for ${s.id}`);
						const out = `${dir}/${s.id.replace(':', '-')}.jpg`;
						writeFileSync(out, Buffer.from(await res.arrayBuffer()));
						shrink(out);
						saved++;
					})
				);
				console.log(`${Math.min(i + 20, wanted.length)} of ${wanted.length}`);
			}
			return saved;
		}
	};
}

const deck = input.toLowerCase().endsWith('.pdf') ? fromPdf(input) : await fromFigma(input);

doc ??= `---\ntitle: ${deck.title}\nat: \ndate: \nrow: \nslides: ${deck.link}\ndraft: true\n---\n`;
const known = new Set([...doc.matchAll(/^## (\S+)/gm)].map((m) => m[1]));
const added = deck.slides.filter((s) => !known.has(s.id));
for (const s of added) {
	// A slide's own words must not read as the start of another block.
	const words = s.words.map((w) => w.replace(/^## /, ''));
	doc = `${doc.trimEnd()}\n\n## ${[s.id, ...words].join('\n\n')}\n`;
}
mkdirSync('src/talks', { recursive: true });
writeFileSync(file, doc);

// A skipped slide gets no image either: files in static/ are published.
const skip = new Set(
	doc
		.split(/^## /m)
		.slice(1)
		.map((block) => block.split('\n').map((l) => l.trim()))
		.filter((lines) => lines.includes('Skip'))
		.map((lines) => lines[0])
);
mkdirSync(dir, { recursive: true });
for (const id of skip) rmSync(`${dir}/${id.replace(':', '-')}.jpg`, { force: true });
const saved = await deck.save(skip);
console.log(`${file}: ${added.length} new slides. ${saved} images in ${dir}/.`);
