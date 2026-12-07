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
cf auth login                                   # once, if not signed in
cf deploy                                       # auto-provisions SUBMISSIONS KV + binds route
```

For a **brand-new** Worker deploy where `LAURA_EMAIL` does not yet exist on Cloudflare, supply it on first deploy via `--secrets-file`:

```bash
printf 'LAURA_EMAIL=%s\n' 'recipient@example.com' > /tmp/fb.env
cf deploy --secrets-file /tmp/fb.env
rm -f /tmp/fb.env
```

Once deployed, switching `LAURA_EMAIL` from Tyler Sabin to Laura’s dedicated email later is a one-line command:

```bash
cf workers secrets update LAURA_EMAIL \
  --worker fruitfulbeginnings-forms \
  --type secret_text \
  --text "laura@example.com"
```

## Checks

```bash
npm test
npm run build
```
