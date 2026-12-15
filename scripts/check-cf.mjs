#!/usr/bin/env node
/**
 * Fail when a new file tells someone to use wrangler, or adds wrangler.toml.
 *
 * The repo standardized on the cf CLI in 2031373. The next intake change
 * (1729021) documented `wrangler kv:key` anyway, and fruitfulbeginnings-forms
 * was created with wrangler.toml (6e41b81) before that worker was migrated.
 *
 * Legacy workers that still have wrangler.toml are listed below. Do not add
 * to that list for a new worker. Use cloudflare.config.ts and npx cf.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

/** Workers that predate cloudflare.config.ts. Migrate with `npx cf migrate` before deploying. */
export const LEGACY_WRANGLER_TOML = [
  'workers/cashclinic-api/wrangler.toml',
  'workers/cashclinic-voice/wrangler.toml',
  'workers/decideact-api/wrangler.toml',
  'workers/prosserhorsehotel-mail/wrangler.toml',
  'workers/yvs-api/wrangler.toml',
];

/**
 * Files that still ship wrangler because the worker has not been migrated.
 * The checker and its test name the tool on purpose. Every other file may
 * mention wrangler only to forbid it (see `mentionsWranglerAsBan`).
 */
export const WRANGLER_WORD_ALLOW = new Set([
  'scripts/check-cf.mjs',
  'scripts/check-cf.test.mjs',
  ...LEGACY_WRANGLER_TOML,
  'workers/cashclinic-api/package.json',
  'workers/cashclinic-voice/package.json',
  'workers/cashclinic-voice/scripts/setup-agent.ts',
  'workers/decideact-api/package.json',
  'workers/yvs-api/package.json',
]);

const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', '.astro', '.wrangler', '.cloudflare']);
const TEXT_EXT = new Set(['.md', '.ts', '.js', '.mjs', '.cjs', '.json', '.toml', '.txt', '.astro', '.yml', '.yaml', '.html', '.css']);

const FIX =
  'Do not use wrangler or add a wrangler.toml. Use npx cf. ' +
  'KV: `npx cf kv keys list --namespace-id <id> --prefix <prefix>` and ' +
  '`npx cf kv keys get <key> --namespace-id <id> --text`. ' +
  'New workers use cloudflare.config.ts (`npx cf dev`, `npx cf build`, `npx cf deploy`). ' +
  'A legacy worker is migrated with `npx cf migrate` before deploy, not by invoking wrangler.';

/** A line that names wrangler only to say not to use it. */
export function mentionsWranglerAsBan(line) {
  return /\b(?:not|no)\s+wrangler\b/i.test(line)
    || /\bnever\b[^.\n]{0,40}\bwrangler\b/i.test(line)
    || /\bdo not\b[^.\n]{0,60}\bwrangler\b/i.test(line)
    || /\bdon'?t\b[^.\n]{0,60}\bwrangler\b/i.test(line)
    || /\brather than\b[^.\n]{0,40}\bwrangler\b/i.test(line);
}

function rel(root, file) {
  return path.relative(root, file).split(path.sep).join('/');
}

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

/**
 * @param {string} root
 * @returns {{ file: string, line: number, text: string }[]}
 */
export function findCfViolations(root) {
  const hits = [];
  for (const file of walk(root)) {
    const name = rel(root, file);
    if (file.endsWith('wrangler.toml') && !LEGACY_WRANGLER_TOML.includes(name)) {
      hits.push({ file: name, line: 1, text: 'new wrangler.toml' });
    }
    if (WRANGLER_WORD_ALLOW.has(name)) continue;
    if (!TEXT_EXT.has(path.extname(file))) continue;
    let body;
    try {
      body = fs.readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    if (body.includes('\0')) continue;
    const lines = body.split(/\r?\n/);
    lines.forEach((text, i) => {
      if (/\bwrangler\b/i.test(text) && !mentionsWranglerAsBan(text)) {
        hits.push({ file: name, line: i + 1, text: text.trim() });
      }
    });
  }
  return hits;
}

function argValue(flag) {
  const i = process.argv.indexOf(flag);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function main() {
  const root = path.resolve(argValue('--root') || ROOT);
  const hits = findCfViolations(root);
  if (!hits.length) {
    console.log('cf check ok');
    return;
  }
  console.error(`cf check failed (${hits.length}):\n`);
  for (const hit of hits) console.error(`- ${hit.file}:${hit.line}: ${hit.text}`);
  console.error(`\n${FIX}\n`);
  process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main();
