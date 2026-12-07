# ops/

Operational scaffolding for Statecraft Systems hosting work — the patterns reused across client/incubator sites that live under or graduate from `statecraft.systems`.

We use Cloudflare’s **`cf`** CLI (not Wrangler) with typed `cloudflare.config.ts` configs.

## Contents

- **`dns-playbook.md`** — DNS setup the same way every time (apex CNAME, www, Cloudflare Pages custom domain dance).
- **`intake-worker-template/`** — copy-paste Cloudflare Worker (`cloudflare.config.ts` + `cf`) for sites that need a contact/intake form. Stores submissions in KV, emails via Resend, optional Slack webhook, optional Path A/B picker.

## How to use the worker template

```sh
# Copy, don't symlink — each project owns its worker
cp -r ~/werk/repos/statecraft.systems/ops/intake-worker-template ~/werk/repos/<your-domain>/worker
cd ~/werk/repos/<your-domain>/worker
npm install

# Update placeholders in cloudflare.config.ts:
# - name ("PROJECT-api")
# - ALLOWED_ORIGIN, NOTIFY_TO, NOTIFY_FROM, PAGES_TARGET, BUNDLE_URL

# First deploy (auto-provisions SUBMISSIONS KV + supplies required secrets)
# Put RESEND_API_KEY=... (and optional ADMIN_TOKEN / SLACK_WEBHOOK) in a temp file, then delete it:
npx cf deploy --secrets-file /tmp/worker-secrets.env
rm -f /tmp/worker-secrets.env

# Updating a secret later
npx cf workers secrets update RESEND_API_KEY --worker <PROJECT>-api --type secret_text --text "<key>"
```

Then strip out the bits you don't need. `path-choice` is YVS-specific (Path A/B picker) — drop it if the project doesn't have a go-live ceremony.

## Philosophy

This is a starting point, not a framework. Copy and modify. If three projects diverge, that's fine — don't try to factor a shared dependency.
