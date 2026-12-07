# Fruitful Beginnings Childcare

Live pre-opening website and private client project room for Laura Sabin’s home childcare in rural North Prosser, Washington.

## Structure

- `/fruitfulbeginnings/` — **Live pre-opening website** ("Homestead Folio"): single-page photographic editorial featuring 12 curated, responsive WebP/JPEG photographs from Laura & Tyler’s farmhouse, kitchen, garden, and orchard; self-hosted `Fraunces` + `Source Sans 3`; honest Washington DCYF licensing and WCCC framing; text-first parent note form (`form_type=visit`).
- `/fruitfulbeginnings/room/` — **Private project room for Laura & Tyler** (`noindex, nofollow`): tracks received vs. remaining photos (Laura portrait + exterior/fenced yard) and collects launch details before moving to Laura’s own domain.
- Legacy preview URLs (`/preview/`, `/comforts/`, `/rhythm/`, `/joining/`, `/contact/`, `/enroll/`) redirect cleanly to `/fruitfulbeginnings/` and its section anchors.

## Factual & legal guardrails

- **Washington State DCYF childcare licensing is pending.** Do not state or imply the home is open, licensed, enrolling, or taking deposits.
- **Working Connections Child Care (WCCC) provider approval is planned after licensing.** Do not imply WCCC is already approved or available on day one, and never imply families owe the gap between private tuition and the state rate (WAC 110-15).
- Do not fabricate a phone number, email address, street address, tuition dollar rate, opening date, licensed capacity cap, fencing claim, CPR completion claim, or household/pet details.
- Do not collect sensitive child health records, allergies, diagnoses, or child names/DOBs on the public web form (WA MHMDA / RCW 19.373).

## Forms & Worker

The parent inquiry form (`form_type=visit`) posts to `/api/fruitfulbeginnings/submit`, accepts either phone or email, backs up every submission to Cloudflare KV `SUBMISSIONS` before sending mail, and delivers via Cloudflare Email Sending (`rooms@statecraft.systems` → `LAURA_EMAIL` secret, temporarily routed to Tyler Sabin until Laura’s dedicated address is ready). See `workers/fruitfulbeginnings-forms/README.md`.

## Moving to Laura’s own domain later

1. Register the chosen domain on Cloudflare.
2. Create `workers/fruitfulbeginnings-site` following `workers/prosserhorsehotel-site/` — mapping `/` → `statecraft-systems.pages.dev/fruitfulbeginnings/`, `/room` → `https://statecraft.systems/fruitfulbeginnings/room/`, `/api/fruitfulbeginnings/*` → `fruitfulbeginnings-forms`, plus domain `robots.txt`, `sitemap.xml`, `llms.txt`, `feed.json`, and an `INDEXABLE` switch.
3. Add the custom domain to `ALLOWED_ORIGINS` on `workers/fruitfulbeginnings-forms` and swap `LAURA_EMAIL` from Tyler’s address to Laura’s.
