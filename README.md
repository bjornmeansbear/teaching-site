# teaching-site

A reference site of the courses, projects, workshops and lectures I've taught
over the years. Lives at teaching.kristianbjornard.com.

## How it works

The record lives in Notion (the **Teaching** database in Portfolio Index,
linked to Course Projects and People & Organizations). A sync script that I run
by hand reads Notion and writes `teaching.json` and `projects.json` in `src/lib/data/`,
which get committed. The site is fully static (SvelteKit + `adapter-static`) and the
build never talks to Notion.

What gets published is decided in Notion, and enforced by the sync script:

- only Teaching rows with **Visibility = Public**
- people and organizations only if **OK to name** is checked
- course projects only if they're mine (**Written by** is blank), or co-written
  with **Co-writer said yes** checked (the site names them), and aren't marked
  **Idea**, and aren't tagged **Check before reuse**
- a brief is linked only if a visitor can open it (no Canvas, no private repo)
- Notes fields are never synced

## Updating

```sh
cp .env.example .env    # once: add the Notion integration token
npm install             # once
npm run sync            # Notion -> src/lib/data/
npm run dev             # look at it
git add src/lib/data && git commit -m "sync teaching data"
```

The Notion integration needs access to Teaching, People & Organizations and
Course Projects. `.env` is git-ignored; never commit the token.

## Project briefs

A project can have its own page at `/projects/<slug>`: put the brief in
`src/projects/<slug>.md`, using the slug from `src/lib/data/projects.json`. The
page takes its title and classes from Notion and its words from the file.

`<!-- notes -->` stay off the page, but this repo is public, so anyone can read
them in the file. Leave out student names, rooms, and links that need a login.

A "How it's graded" section stays off the page too, and so does a line like
"Fourteen points." The site shares the project, not the grading.

If a project is based on someone else's, end the brief with a "Where this comes
from" section: who, what, where, when, and a link.

## Talk pages

A talk can have its own page at `/talks/<slug>`: the words as an essay, with
the slides alongside as illustration. A slide with no words sits with the
passage before it.

```sh
npm run talk -- <slug> "<figma link to the deck's page>"
```

A Figma link needs `FIGMA_TOKEN` in `.env`. Anything else (Canva, Penpot,
Google Slides, Keynote): export a PDF and give the command that file instead
(needs `brew install poppler`), then put the deck's link in `slides:`. PDF
slides are matched by page number, so a slide inserted mid-deck shifts the words.

The command exports the slide images to
`static/talks/<slug>/` and writes `src/talks/<slug>.md`, with one block per
slide. Write in that file: running the command again refreshes the images and
adds new slides at the end, without touching what's there.

In a block, `### ` starts a section heading, `*word*` is italic, `Skip` leaves the slide off the page, `Alt:` describes an image and
`Credit:` sets small credit text. `draft: true` keeps the page and its words out
of the build (see it with `npm run dev`). Its images are still published with the
site, and committed files are public in this repo, so check every slide for
anything private first.
`row:` is the Notion Teaching row, which links the list to the page.

In the words, `[text](https://…)` makes a link and `*text*` italics. Link a
thing the first time it comes up: its Bjornpaedia page or its case study on
a.wjerk.shop.

## Hosting

**GitHub Pages, not Cloudflare Pages** like my other sites. I chose it to learn
how GitHub Actions works. `.github/workflows/deploy.yml` builds the site on
every push to `main` and publishes `build/`. DNS for
teaching.kristianbjornard.com is in Cloudflare, pointing at GitHub, and
`static/CNAME` tells GitHub which domain the site answers to. Pushing the
synced JSON is the publish step.

## Design

Styled with `src/lib/kit.css`, copied verbatim from
`~/Code/color-system-and-guidelines` and mapped into Tailwind 4 in
`src/routes/layout.css`. Re-copy it with that repo's `scripts/sync.py`.

## License

Writing and data: CC BY-SA 4.0. Code: AGPL-3.0. `kit.css` is public domain;
student work belongs to the students. See `LICENSE`.
