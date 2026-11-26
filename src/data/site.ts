// Public pages of the main site, for /llms.txt, /feed.json and /sitemap.xml.
// Client project rooms (/pnw, /runcible, /prosser, /prosserhorsehotel and the other
// folders under public/) are deliberately absent and must stay absent.
// `updated` is the date the page's content last changed (YYYY-MM-DD).
import { plates } from './work';
import { disciplines } from './disciplines';

export const SITE_URL = 'https://statecraft.systems';
export const SITE_NAME = 'Statecraft Systems';
export const SITE_DESCRIPTION =
  'Statecraft Systems practises the craft of good rule at small scale. It builds the systems small institutions run on, such as patient intake for a clinic or direct booking for a rental house, with the people who run them.';

/** Date of the last change to the factual summaries (ledes, footer statement) on pages that use it. */
export const QUICK_ANSWER_DATE = '2026-10-27';
/** Date of the last pass that changed what the main pages say (not only how they look). */
export const REVISED = '2026-11-26';
/** Date the disciplines pages were last changed. */
export const DISCIPLINES_REVISED = '2026-11-17';

export interface PublicPage {
  path: string;
  title: string;
  summary: string;
  updated: string;
  section: 'Main' | 'Work' | 'Disciplines' | 'Details';
}

export const publicPages: PublicPage[] = [
  { path: '/', title: 'Statecraft Systems', section: 'Main', updated: REVISED,
    summary: 'Statecraft Systems, the practice of Moritz Bierling, practises the craft of good rule at small scale. It builds the systems small institutions run on, such as patient intake for a clinic or direct booking for a rental house, with the people who run them. They own the result.' },
  { path: '/work/', title: 'In practice', section: 'Main', updated: REVISED,
    summary: 'Four places Statecraft Systems has built with: a family-owned vacation rental, a telemedicine practice, a jobsite-supply wholesaler and a child-recovery nonprofit. Each is run by its own people on systems it owns, and each points at the proposition of the thesis it bears on.' },
  ...plates.map((p): PublicPage => ({
    path: `/work/${p.slug}/`, title: `${p.place}: ${p.title.toLowerCase()}`, section: 'Work', updated: REVISED, summary: p.summary,
  })),
  { path: '/method/', title: 'Method', section: 'Details', updated: '2026-11-16',
    summary: 'How a Statecraft Systems build runs, in four stages: one conversation; working versions reviewed in a private project room; launch on sign-off, with a written account of how it runs; then the client runs it or keeps a monthly care plan.' },
  { path: '/thesis/', title: 'Thesis', section: 'Main', updated: REVISED,
    summary: 'Ten propositions on good rule. It is scarce, it does not maintain itself, and it lasts only where a structure carries it. Also what the name Statecraft Systems means.' },
  { path: '/disciplines/', title: 'Disciplines', section: 'Main', updated: DISCIPLINES_REVISED,
    summary: 'The four bodies of work the practice draws on, each with a page of its own: structural dynamics (Robert Fritz), natural law (Curt Doolittle), currency design (Arthur Brock) and operative traditions (Miguel A. Fernandez). Each page says what the source holds, how Statecraft Systems uses it, where that use stops and where to read the source.' },
  ...disciplines.map((d): PublicPage => ({
    path: `/disciplines/${d.slug}/`, title: `${d.name} (${d.by})`, section: 'Disciplines', updated: DISCIPLINES_REVISED, summary: d.summary,
  })),
  { path: '/contact/', title: 'Work with us', section: 'Main', updated: REVISED,
    summary: 'Describe your place to Statecraft Systems: what happens now, what should happen instead, and who carries it today. Moritz Bierling reads every description and replies.' },
  { path: '/support/', title: 'Support', section: 'Details', updated: '2026-10-14',
    summary: 'How Statecraft Systems clients get help: contact, response times and billing.' },
  { path: '/terms/', title: 'Terms', section: 'Details', updated: '2026-10-14',
    summary: "Terms of service for Statecraft Systems website work and care plans: what's included, third-party costs, billing, cancellation and ownership." },
  { path: '/privacy/', title: 'Privacy', section: 'Details', updated: '2026-10-14',
    summary: 'What data Statecraft Systems keeps for outreach, client websites, form submissions and billing, why, and how to reach us.' },
];

export const absolute = (path: string) => new URL(path, SITE_URL).href;
