# Pages Functions

Cloudflare Pages Functions for statecraft.systems.

## Intake Forms (prosser-answers, pnw-answers)

Client intake forms at `/prosser` and `/pnw` submit answers to these endpoints, which store them in Cloudflare KV.

### Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/prosser-answers` | POST | Store Prosser form submission |
| `/api/pnw-answers` | POST | Store PNW form submission |
| `/api/pnw-answers` | GET | Retrieve stored PNW answers (requires room session) |

### KV Storage

All submissions are stored in a KV namespace bound as `INTAKE_FORMS`. Key schema:

```
prosser:submission:<uuid>    -> full submission record (365-day TTL)
prosser:latest:<reviewer-id> -> pointer to most recent submission
prosser:index                -> JSON array of all submission IDs

pnw:submission:<uuid>        -> full submission record (365-day TTL)
pnw:latest:<reviewer-id>     -> pointer to most recent submission
pnw:index                    -> JSON array of all submission IDs
```

### Reading Submissions

To list all submissions for a form:

```bash
# List all Prosser submission keys
wrangler kv:key list --namespace-id <INTAKE_FORMS_ID> --prefix "prosser:submission:"

# List all PNW submission keys
wrangler kv:key list --namespace-id <INTAKE_FORMS_ID> --prefix "pnw:submission:"

# Get a specific submission
wrangler kv:key get --namespace-id <INTAKE_FORMS_ID> "prosser:submission:<uuid>"
```

Or read the index to get all IDs at once:

```bash
wrangler kv:key get --namespace-id <INTAKE_FORMS_ID> "prosser:index"
wrangler kv:key get --namespace-id <INTAKE_FORMS_ID> "pnw:index"
```

### Setup Required

Before the forms work, the KV namespace must be created and bound:

1. **Create the KV namespace:**
   ```bash
   npx cf kv namespaces create --title "statecraft-intake-forms"
   ```

2. **Bind to Pages project** (via Cloudflare Dashboard or `wrangler pages`):
   - Go to Cloudflare Dashboard → Pages → statecraft-systems → Settings → Functions
   - Add KV namespace binding: `INTAKE_FORMS` → `statecraft-intake-forms`

3. **For local dev** (optional), create a `.dev.vars` file:
   ```
   # Other secrets for room sessions etc.
   ```

### Submission Record Format

Each submission record contains:

```json
{
  "submission_id": "uuid",
  "received_at": "ISO timestamp",
  "reviewer": { "name": "string", "id": "string" },
  "page": "URL",
  "origin": "origin header",
  "ip": "CF-Connecting-IP",
  "user_agent": "string",
  "answers": [{ "id": "string", "title": "string", "answer": "string" }],
  "progress": { "answered": 0, "total": 0, "notes": 0 },  // PNW only
  "picks": { "key": "value" },                             // PNW only
  "fields": { "key": "value" }                             // PNW only
}
```

## Room Sessions (pnw-session, runcible-session)

Gated room session management. See `lib/room.ts` for details.

## Other Endpoints

- `/api/pnw-session` — PNW room session handling
- `/api/runcible-session` — Runcible room session handling
