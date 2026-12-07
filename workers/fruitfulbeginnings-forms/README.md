# fruitfulbeginnings-forms

Receives the unified inquiry form (`form_type=visit`) on Fruitful Beginnings Childcare (and stays backwards-compatible with legacy `acquainted` and `hello` payloads), backs up every valid submission to Cloudflare KV `SUBMISSIONS`, and emails it via Cloudflare Email Sending.

## Routes

| Method | Path | Behavior |
|---|---|---|
| `POST` | `/api/fruitfulbeginnings/submit` | Unified Visit & Opening-List inquiry (`form_type=visit`), plus legacy `acquainted` / `hello` |
| `GET` | `/api/fruitfulbeginnings/status` | `{ ready: true/false }` so the page stays in quiet preview mode until mail is wired. Never reveals `LAURA_EMAIL`. |

## Reliability & security

- **Spam:** Honeypot field named `website`. Filled submissions return `{ ok: true }` without emailing or storing.
- **Backup before send:** Bound KV namespace `SUBMISSIONS` stores every valid submission for 180 days *before* calling `env.EMAIL.send`, preventing silent inquiry loss if email delivery fails.
- **Custom domains:** Set comma-separated origins in `ALLOWED_ORIGINS` when Laura’s own domain goes live.
- **Text-first contact:** `form_type=visit` accepts **either** `phone` or `email` (or both), records `preferred_contact` (`text` | `call` | `email`), and supports multi-select `topics` alongside `topic`.
- **No premature license claims:** Outgoing mail explicitly notes that Washington State DCYF childcare licensing is pending and WCCC provider approval is planned after licensing.

## Temporary recipient & handoff

- Temporarily routed to Tyler Sabin via the `LAURA_EMAIL` Worker secret until Laura’s dedicated email address is confirmed.
- Switching to Laura later is a one-command update: `npx wrangler secret put LAURA_EMAIL` from `workers/fruitfulbeginnings-forms/`.

## Checks

```bash
npm test
```
