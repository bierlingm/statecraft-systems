import type { APIRoute } from 'astro';
import { publicPages, absolute } from '../data/site';

// Plain summary for AI assistants (https://llmstxt.org). Facts only from the site itself.
// Project rooms are never listed here.
export const GET: APIRoute = () => {
  const section = (name: string) =>
    publicPages
      .filter((p) => p.section === name)
      .map((p) => `- [${p.title}](${absolute(p.path)}): ${p.summary}`)
      .join('\n');

  const body = `# Statecraft Systems

> Statecraft Systems practises the craft of good rule at small scale. It builds the systems small institutions run on, such as patient intake for a clinic or direct booking for a rental house, with the people who run them. It is the practice of Moritz Bierling, run as Statecraft Systems LLC, a US company.

Last updated: ${publicPages.map((p) => p.updated).sort().at(-1)}

- What it does: designs and builds intake, booking and enquiry systems with the people who use them. The client reviews every version and owns the result.
- How a build runs: (1) one conversation with the person who does the work now; (2) working versions reviewed in a project room, a private page holding the current draft, the proposal with a one-time fee, the questions, and a dated record of every version and decision; (3) launch when the client signs off, with a written account of how everything runs; (4) the client runs it, or Statecraft Systems runs it on a monthly care plan that either side can cancel with 30 days' written notice. A small site takes one to three weeks. The direct booking build took 22 days: nine reviewed versions and the launch.
- How to start: describe the place on the contact page (what happens now, what should happen instead, who carries it today). Moritz Bierling reads every description and replies. After launch a client can keep a monthly care plan that keeps the site online and secure and covers small changes.
- About the company: statecraft is an old word for the craft of ruling well, practised here at the scale where one person can still see the whole place. The thesis in one line: good rule is scarce, does not maintain itself, and lasts only where a structure carries it. Disciplines: structural dynamics (Robert Fritz), natural law (Curt Doolittle), currency design (Arthur Brock) and operative traditions (Miguel A. Fernandez). Each has its own page, which keeps what the source says apart from how Statecraft Systems uses it and states where that use stops.
- What clients keep: their domains, content, data and accounts, set up under an address they control, whether or not Statecraft Systems stays involved.
- In practice (places are described without being named, and each points at the proposition of the thesis it bears on): a family-owned vacation rental that takes bookings on its own site; a cash-pay telemedicine practice whose intake follows a fixed protocol while the physician decides (a pilot, on synthetic data); a regional jobsite-supply wholesaler whose trade requests arrive in one inbox run by the counter staff; a child-recovery nonprofit with one page for donating airline miles.
- Contact: m@statecraft.systems. Moritz Bierling replies. Client support: contact@statecraft.systems.

## Main

${section('Main')}

## In practice

${section('Work')}

## Disciplines

${section('Disciplines')}

## Optional

${section('Details')}
- [JSON feed of these pages](${absolute('/feed.json')})
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
