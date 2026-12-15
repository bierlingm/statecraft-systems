#!/usr/bin/env node
/**
 * The intake template was copied from workers/yvs-api (b44b56a).
 * The GitHub fallback in that copy was typed as yakimavalleysupply.com;
 * the live worker uses yakimavalleysupply-website. A later project copied
 * from the template would inherit the wrong repo.
 *
 * Every github.com URL in ops/intake-worker-template must be a PROJECT
 * placeholder, or the same URL the live yvs-api worker uses.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

export function githubUrls(text) {
  return [...String(text).matchAll(/https:\/\/github\.com\/[A-Za-z0-9._~:/?#@!$&()*+,;=%-]+/g)]
    .map((m) => m[0].replace(/[),.;'"]+$/, ''));
}

/**
 * @param {{ file: string, text: string }[]} templateFiles
 * @param {string} workerText workers/yvs-api source
 * @returns {string[]}
 */
export function checkTemplateUrls(templateFiles, workerText) {
  const live = new Set(githubUrls(workerText));
  const errors = [];
  for (const file of templateFiles) {
    for (const url of githubUrls(file.text)) {
      if (url.includes('PROJECT')) continue;
      if (live.has(url)) continue;
      errors.push(
        `${file.file} has ${url}\n` +
          'ops/intake-worker-template was copied from workers/yvs-api (b44b56a) and this GitHub URL is not the live worker\'s.\n' +
          'Use the repo URL from workers/yvs-api/src/index.ts, or a PROJECT placeholder (cloudflare.config.ts uses github.com/bierlingm/PROJECT-DOMAIN).',
      );
    }
  }
  return errors;
}

function readTemplateFiles(root) {
  const dir = path.join(root, 'ops', 'intake-worker-template');
  const out = [];
  const walk = (current) => {
    if (!fs.existsSync(current)) return;
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules') continue;
        walk(full);
      } else if (/\.(ts|js|mjs|json|md|toml)$/.test(entry.name)) {
        out.push({
          file: path.relative(root, full).split(path.sep).join('/'),
          text: fs.readFileSync(full, 'utf8'),
        });
      }
    }
  };
  walk(dir);
  return out;
}

function main() {
  const workerPath = path.join(ROOT, 'workers', 'yvs-api', 'src', 'index.ts');
  const errors = checkTemplateUrls(readTemplateFiles(ROOT), fs.readFileSync(workerPath, 'utf8'));
  if (!errors.length) {
    console.log('intake template check ok');
    return;
  }
  console.error(`intake template check failed (${errors.length}):\n`);
  for (const error of errors) console.error(`- ${error}\n`);
  process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main();
