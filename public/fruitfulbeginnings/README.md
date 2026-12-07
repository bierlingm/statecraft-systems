# Fruitful Beginnings

A preview for Laura Sabin’s home childcare in North Prosser, Washington. Pages are `noindex`. Tyler’s early drafts (November 2026) are the source of the words. He expects to slim them, and maybe fold some tabs together, later. Drawings of the orchard, the house, the table, and the yard hold the places where Laura’s photographs will go. The only visible note that this is a preview is the ribbon at the top of each page.

## The story

Fruitful Beginnings Childcare is a small Christian home for potty-trained children ages 3 to 5, among organic blueberry fields at the foot of Rattlesnake Mountain. The line is “Faith, family and a childhood worth cherishing.” The hero is “Little Roots. Fruitful Beginnings.”

Laura grew up on a ranch in North Idaho in a large Christian family with eleven siblings, and she cared for nieces and nephews. That is her welcome, in her first person. The philosophy is the Fruit of the Spirit (Galatians 5:22–23): love, joy, peace, patience, kindness, goodness, faithfulness, gentleness, and self-control.

Washington State childcare licensing is **pending**. Financial assistance for eligible families is **pending provider approval**. Do not say the home is licensed, DCYF approved, or that families can already receive help paying. On Joining Our Family, Working Connections Child Care is named, with Washington’s own explanation of the program, and the sentence “We are working toward licensing and participation in this program…”

Hours are Monday–Friday, 7:00 AM–5:00 PM. Visits are by appointment only, and a visit is required before enrollment. There is no price on the site. Tuition is “Contact us for tuition and availability.”

## The voice

Warm, plain, and spoken to parents. Their sentences stay as written. Light polish is only for consistency: typographic apostrophes, the shared header and footer, and drawing captions that name the place. Do not add facts they did not write. Do not print notes about the website, stock photos, or forms that “do not send.”

## The pages

1. Home. Hero, welcome, Meet Laura, Our Philosophy, What Makes Us Different (including the two pending lines), Come Visit Us.
2. Home Comforts. The countryside, a home away from home, the kitchen table, room to roam, country living, small by intention.
3. Our Daily Rhythm. Their timed day, the balance of the day, four pillars, Let Children Be Children, Growing with the Seasons, and January 2027 with no events yet.
4. Joining Our Family (`/fruitfulbeginnings/joining/`). Enrollment at a Glance, four steps, Working Connections Child Care, the Let’s Get Acquainted form, and Formal Enrollment. `/fruitfulbeginnings/enroll/` only points here. Sensitive information is not collected on this form.
5. Contact Us. Call or text, a message, a visit, the countryside, hours, and Send Us a Little Hello. Phone, email, and Facebook are placeholders until Laura confirms them.

## Still needed from Laura and Tyler

- Photographs of Laura, the house, meals, the yard, and the scenery
- Phone number
- Email address, including the form recipient (`LAURA_EMAIL` on `workers/fruitfulbeginnings-forms` — not set)
- Facebook link
- License status and license number, once granted
- Working Connections Child Care provider approval
- Holiday closures, and any events for the calendar
- Domain
- Laura’s approval of these words, including the first-person welcome and any edits made while setting the type

## Forms

Let’s Get Acquainted (`form_type=acquainted`) and Send Us a Little Hello (`form_type=hello`) post to `/api/fruitfulbeginnings/submit`. Until `LAURA_EMAIL` is set, the endpoint answers that the note could not be sent just yet, and sends nothing. See `workers/fruitfulbeginnings-forms/README.md`. The worker is not deployed.

## Before this is public

These shared files were left unchanged on purpose. When the preview should follow the other rooms:

- `public/robots.txt` — add `Disallow: /fruitfulbeginnings` in both the AI-search group and the `User-agent: *` group. `public/fruitfulbeginnings/robots.txt` is not the file crawlers read.
- `public/_redirects` — optional, matching the other rooms. `/fruitfulbeginnings/enroll/` is a page inside this room that points at `/fruitfulbeginnings/joining/`, because the shared redirects file was not edited.
- `public/sitemap.xml` — do not list these pages while they are `noindex`.
