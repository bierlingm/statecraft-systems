import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { findCfViolations, mentionsWranglerAsBan } from './check-cf.mjs';

function tempRepo() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'cf-check-'));
}

test('a new wrangler.toml is rejected', () => {
  const root = tempRepo();
  const dir = path.join(root, 'workers', 'fruitfulbeginnings-forms');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'wrangler.toml'), 'name = "fruitfulbeginnings-forms"\nmain = "src/index.js"\n');
  const hits = findCfViolations(root);
  assert.ok(hits.some((h) => h.file === 'workers/fruitfulbeginnings-forms/wrangler.toml'));
});

test('a documented wrangler kv command is rejected', () => {
  const root = tempRepo();
  const dir = path.join(root, 'functions');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'README.md'), '# Forms\n\nwrangler kv:key list --namespace-id <ID>\n');
  const hits = findCfViolations(root);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].line, 3);
});

test('naming wrangler in order to forbid it is allowed', () => {
  assert.equal(mentionsWranglerAsBan('Use the cf CLI, never wrangler.'), true);
  assert.equal(mentionsWranglerAsBan('Do not use wrangler or add a wrangler.toml.'), true);
  assert.equal(mentionsWranglerAsBan('wrangler kv:key list --namespace-id ID'), false);
});

test('a legacy wrangler.toml is still allowed', () => {
  const root = tempRepo();
  const dir = path.join(root, 'workers', 'yvs-api');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'wrangler.toml'), '# Create with: wrangler kv namespace create "SUBMISSIONS"\nname = "yvs-api"\n');
  assert.deepEqual(findCfViolations(root), []);
});
