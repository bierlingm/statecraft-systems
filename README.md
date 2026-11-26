# Statecraft Systems

Website for [statecraft.systems](https://statecraft.systems). A static site built with Astro.

## Tech Stack

- [Astro](https://astro.build/) v5 — static output; no client script. All motion is CSS and is off under `prefers-reduced-motion`.
- Archivo (variable width and weight, OFL) + [Berkeley Mono](https://usgraphics.com/products/berkeley-mono)

## Setup

```bash
npm install
```

## Development

```bash
npm run dev
```

Dev server runs at `http://localhost:4321`.

## Build

```bash
npm run build
```

Static files output to `dist/`. Build also runs the meta/social audit (see below).

## Meta & social previews

Every **public** HTML page must ship with:

- `<title>` and `meta description`
- Open Graph: `og:type`, `og:title`, `og:description`, `og:url`, `og:image`
- Twitter: `twitter:card`, `twitter:title`, `twitter:description`, `twitter:image`
- Image files that exist in the build (`public/og-default.png` is the site-wide fallback, 1200×630)

**Astro pages** inherit this from `src/layouts/BaseLayout.astro` — pass `title` (required) and optionally `description`, `image`, `imageAlt`, or `noindex`.

**Static HTML under `public/`** must include the tags by hand. Copy a complete block from e.g. `public/cashclinic/index.html`.

**Gated / admin pages** (`meta name="robots" content="noindex"`) only need a title.

```bash
npm run check:meta   # audit dist/ only (after a build)
npm run build        # astro build + check:meta (fails if anything is missing)
```

## Preview

```bash
npm run preview
```

Serves the production build locally for review.

## Pages

| Path | File | Description |
|------|------|-------------|
| `/` | `src/pages/index.astro` | Home: the claim, three propositions, the places in practice, the Work with us form |
| `/work`, `/work/:slug` | `src/pages/work/` | In practice: the places we have built with (described, not named), from `src/data/work.ts`. Each points at a proposition in `src/data/thesis.ts` |
| `/method` | `src/pages/method.astro` | How a build runs. Linked from the footer and the contact page only |
| `/instruments` | redirect in `astro.config.mjs` | Removed; leads to `/` |
| `/werk` | `src/pages/werk.astro` | werk. Not linked from the site or listed in llms.txt, feed or sitemap; kept only because the werk repo links to it |
| `/practice`, `/operating-records` | redirects in `astro.config.mjs` | Removed; lead to `/thesis` and `/` |
| `/thesis` | `src/pages/thesis/index.astro`, `src/data/thesis.ts` | Ten propositions and what the name means. Names no project or programme |
| `/disciplines` | `src/pages/disciplines/index.astro` | The four disciplines as plates, and what each is used for |
| `/disciplines/:slug` | `src/pages/disciplines/[slug].astro`, `src/data/disciplines.ts` | One discipline: who worked it out, a figure, what it says with checked quotations, how we use it, where our use stops, sources |
| `/thesis/full` | redirect in `astro.config.mjs` | Removed; leads to `/thesis` |
| `/contact`, `/contact/sent`, `/contact/not-sent` | `src/pages/contact/`, `src/components/Door.astro`, `functions/api/enquiry.ts` | Work with us: the form, which posts to a Pages Function that mails it with `CF_EMAIL_TOKEN` and `CF_ACCOUNT_ID` (to `ENQUIRY_TO`, default m@statecraft.systems) |

Old routes `/approach`, `/services`, `/about` redirect via `public/_redirects`.
Client rooms and demos under `public/` (`prosser/`, `cashclinic/`, `pnw/`, …) are standalone and untouched by the site design.

## Content Sources

- `src/data/work.ts` — the plates. Clients are described, not named; every claim must be defensible (see `brand.md`).
- `src/components/Drawing.astro` — the line drawing for each plate.
- `src/content/brand.md` — brand voice and visual principles
- `DESIGN-AMBITIOUS.md` — the three directions explored for the 2026-11 pass and the system that was built

## Reference Vault

`vault/` contains reference and working notes in Obsidian format. Not used at build time.

## Fonts

Self-hosted in `public/fonts/`: Archivo (variable, OFL) for statements and reading text, Berkeley Mono (licensed) for labels and record. The Newsreader files are no longer used by the main site. The `.otf` Berkeley Mono files are still used by `public/prosser/project.css`.

## Project Structure

```
statecraft-systems/
├── public/
│   └── fonts/                 # Berkeley Mono .otf files
├── src/
│   ├── content/               # Thesis and brand documents
│   ├── layouts/               # BaseLayout (header, footer, shared structure)
│   ├── pages/                 # Astro page components
│   └── styles/                # Global CSS and design tokens
├── vault/                     # Obsidian reference vault
├── astro.config.mjs
└── package.json
```
