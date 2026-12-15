import assert from 'node:assert/strict';
import test from 'node:test';
import { checkTemplateUrls } from './check-template.mjs';

const LIVE = `
  const bundleUrl = env.BUNDLE_URL || 'https://github.com/bierlingm/yakimavalleysupply-website/releases/latest';
  const repoUrl = 'https://github.com/bierlingm/yakimavalleysupply-website';
`;

test('the mistyped template repo fails', () => {
  const errors = checkTemplateUrls(
    [{
      file: 'ops/intake-worker-template/src/index.ts',
      text: "const repoUrl = 'https://github.com/bierlingm/yakimavalleysupply.com';",
    }],
    LIVE,
  );
  assert.equal(errors.length, 1);
  assert.match(errors[0], /yakimavalleysupply\.com/);
  assert.match(errors[0], /PROJECT-DOMAIN/);
});

test('a PROJECT placeholder and the live repo URL pass', () => {
  const errors = checkTemplateUrls(
    [{
      file: 'ops/intake-worker-template/src/index.ts',
      text: "const repoUrl = 'https://github.com/bierlingm/PROJECT-DOMAIN';\nconst same = 'https://github.com/bierlingm/yakimavalleysupply-website';",
    }],
    LIVE,
  );
  assert.deepEqual(errors, []);
});
