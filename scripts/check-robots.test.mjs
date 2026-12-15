import assert from 'node:assert/strict';
import test from 'node:test';
import { checkRobots } from './check-robots.mjs';

const SEGMENTS = ['prosser', 'prosserhorsehotel', 'pnw', 'fruitfulbeginnings'];

function robots({ home = 'Disallow: /prosser$', starHome = home, previewHome = home, fruitfulAllow = true }) {
  return `User-agent: OAI-SearchBot
Allow: /
${home}
Disallow: /pnw
Disallow: /prosserhorsehotel
Disallow: /fruitfulbeginnings

User-agent: *
Allow: /
${starHome}
Disallow: /pnw
Disallow: /prosserhorsehotel
Disallow: /fruitfulbeginnings

User-agent: Twitterbot
Allow: /
${fruitfulAllow ? 'Allow: /fruitfulbeginnings' : 'Disallow: /fruitfulbeginnings'}
${previewHome}
Disallow: /pnw
Disallow: /prosserhorsehotel
Disallow: /fruitfulbeginnings/room
`;
}

test('a bare /prosser rule matches Prosser Horse Hotel', () => {
  const errors = checkRobots(robots({ home: 'Disallow: /prosser', starHome: 'Disallow: /prosser', previewHome: 'Disallow: /prosser' }), {
    segments: SEGMENTS,
  });
  assert.ok(errors.some((e) => e.includes('matches /prosserhorsehotel') && e.includes('Disallow: /prosser$')));
});

test('end-anchored and directory rules keep the two rooms apart', () => {
  const errors = checkRobots(
    robots({
      home: 'Disallow: /prosser$\nDisallow: /prosser/',
      starHome: 'Disallow: /prosser$\nDisallow: /prosser/',
      previewHome: 'Disallow: /prosser$\nDisallow: /prosser/',
    }),
    {
      segments: SEGMENTS,
      htmlFiles: [{ urlPath: '/fruitfulbeginnings/index.html', file: 'public/fruitfulbeginnings/index.html', noindex: true }],
    },
  );
  assert.deepEqual(errors, []);
});

test('AI-search and User-agent: * must disallow the same paths', () => {
  const mismatched = checkRobots(
    `User-agent: OAI-SearchBot
Disallow: /pnw
Disallow: /cake-baking-online
User-agent: *
Disallow: /pnw
User-agent: Twitterbot
Disallow: /pnw
Disallow: /cake-baking-online
`,
    { segments: SEGMENTS },
  );
  assert.ok(mismatched.some((e) => e.includes('cake-baking-online') && e.includes('User-agent: *')));
});

test('a link-preview Allow on an indexable page fails', () => {
  const errors = checkRobots(robots({}), {
    segments: SEGMENTS,
    htmlFiles: [{ urlPath: '/fruitfulbeginnings/index.html', file: 'public/fruitfulbeginnings/index.html', noindex: false }],
  });
  assert.ok(errors.some((e) => e.includes('noindex') && e.includes('fruitfulbeginnings')));
});
