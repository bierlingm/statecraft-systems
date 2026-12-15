# Agent instructions — statecraft.systems

## Cloudflare CLI: use `cf`, never `wrangler`

This repository uses Cloudflare’s unified **`cf`** CLI (install globally with `npm install -g cf`, or run `npx cf` inside any worker directory where `cf` is a `devDependency`, such as `workers/fruitfulbeginnings-forms`). **Do not use `wrangler` or create new `wrangler.toml` files.**

- **Auth:** `npx cf auth login` · `npx cf auth whoami`
- **Command discovery:** `npx cf cli search "<action and resource>"` (keep queries anonymous — never pass domains, emails, tokens, or account IDs)
- **Worker config:** TypeScript `cloudflare.config.ts` (`defineConfig`, `bindings`, `triggers` from `"cf/config"`) bundled with `@cloudflare/vite-plugin` + `vite`
- **Build & deploy Worker:** `npx cf build` · `npx cf deploy` (auto-provisions `bindings.kv()`, etc. by default; on a brand-new Worker that declares `bindings.secret()`, pass `--secrets-file <path>` on the first deploy)
- **Worker secrets (subsequent updates):** `npx cf workers secrets update <NAME> --worker <WORKER> --type secret_text --text "<value>"`
- **KV namespaces:** `npx cf kv namespaces create --title <NAME>`
- **Live logs:** `npx cf observability tail --worker <WORKER>`
- **Pages:** `statecraft.systems` auto-deploys from `master` via Cloudflare Pages Git integration; manual deploy fallback is `npx cf pages deploy dist`
- **Legacy workers:** Older subdirectories under `workers/` that still have a `wrangler.toml` should be migrated via `npx cf migrate` before deploying rather than invoking `wrangler`.

## Repository layout & rules

- **Main site (`src/`):** Astro v5 static build. Run `npm run build` (`node scripts/check-robots.mjs`, then `node scripts/check-cf.mjs`, then `node scripts/check-template.mjs`, then `astro build`, then `node scripts/check-meta.mjs`). In restricted/sandboxed environments, prefix with `ASTRO_TELEMETRY_DISABLED=1`.
- **Client rooms & hosted previews (`public/<client>/`):** Standalone HTML/CSS/JS untouched by Astro’s design system. Do not alter client copy, pricing, or visual direction unless asked.
- **Crawler & redirect wiring:**
  - Add new redirects in `public/_redirects`.
  - Disallow private rooms in `public/robots.txt` (both the AI-search group and `User-agent: *`). Only allow link-preview bots on routes meant to show rich share cards while staying `noindex`. A room rule must not prefix-match a different room: `Disallow: /prosser` also matches `/prosserhorsehotel`, so the home room is `/prosser$` and `/prosser/`. `node scripts/check-robots.mjs` fails the build when this slips.
- **Pages Functions (`functions/`):** Invite-link gates and API endpoints (`functions/lib/`).
- **Secrets:** Never commit `.dev.vars`, tokens, or private client email addresses into config files.
