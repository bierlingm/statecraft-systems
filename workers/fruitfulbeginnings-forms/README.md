# fruitfulbeginnings-forms

Receives the unified inquiry form (`form_type=visit`) on Fruitful Beginnings Childcare (and stays backwards-compatible with legacy `acquainted` and `hello` payloads), backs up every valid submission to Cloudflare KV `SUBMISSIONS`, and emails it via Cloudflare Email Sending.

Configured with `cloudflare.config.ts` for Cloudflare’s **`cf`** CLI (not Wrangler).

## Routes

| Method | Path | Behavior |
|---|---|---|
| `POST` | `/api/fruitfulbeginnings/submit` | Unified Visit & Opening-List inquiry (`form_type=visit`), plus legacy `acquainted` / `hello` |
| `GET` | `/api/fruitfulbeginnings/status` | `{ ready: true/false }` so the page stays in quiet preview mode until mail is wired. Never reveals `LAURA_EMAIL`. |

## Reliability & security

- **Spam:** Honeypot field named `website`. Filled submissions return `{ ok: true }` without emailing or storing.
- **Backup before send:** Bound KV namespace `SUBMISSIONS` (`bindings.kv()`, auto-provisioned by `cf deploy`) stores every valid submission for 180 days *before* calling `env.EMAIL.send`, preventing silent inquiry loss if email delivery fails.
- **Custom domains:** Set comma-separated origins in `ALLOWED_ORIGINS` in `cloudflare.config.ts` when Laura’s own domain goes live.
- **Text-first contact:** `form_type=visit` accepts **either** `phone` or `email` (or both), records `preferred_contact` (`text` | `call` | `email`), and supports multi-select `topics` alongside `topic`.
- **No premature license claims:** Outgoing mail explicitly notes that Washington State DCYF childcare licensing is pending and WCCC provider approval is planned after licensing.

## Deploy & secret management (`cf`)

```bash
cd workers/fruitfulbeginnings-forms
npm install
npx cf auth login                               # once, if not signed in
npx cf deploy                                   # auto-provisions SUBMISSIONS KV + binds route
npx cf workers secrets update LAURA_EMAIL \
  --worker fruitfulbeginnings-forms \
  --text "tjsab040@gmail.com"                   # temporary: Tyler Sabin until Laura's inbox is ready
```

Switching to Laura’s dedicated email later is the same one-line `cf workers secrets update LAURA_EMAIL` command.

## Checks

```bash
npm test
npm run build
```
