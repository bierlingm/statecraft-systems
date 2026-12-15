#!/usr/bin/env node
/**
 * Fail the build when robots.txt rules mix up two rooms, or when the
 * hand-copied user-agent groups drift apart.
 *
 * Robots paths are prefixes. `Disallow: /prosser` also matches
 * /prosserhorsehotel, so a rule for the Prosser Home room closes the
 * Prosser Horse Hotel room. That has been true since robots.txt was added
 * (f8fd74d) and was copied into every later user-agent group.
 *
 * A room rule must not match a URL whose first path segment is a different
 * name. Close the home room with both of these lines:
 *   Disallow: /prosser$
 *   Disallow: /prosser/
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

export function parseRobots(text) {
  const groups = [];
  let current = null;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) continue;
    const m = /^(user-agent|allow|disallow)\s*:\s*(.*)$/i.exec(line);
    if (!m) continue;
    const kind = m[1].toLowerCase();
    const value = m[2].trim();
    if (kind === 'user-agent') {
      if (!current || current.rules.length) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value);
    } else if (current) {
      current.rules.push({ kind, path: value });
    }
  }
  return groups;
}

/** Google/Bing end-anchor (`$`) and `*` ; otherwise a prefix match, per robots.txt. */
export function ruleMatches(pattern, pathname) {
  if (!pattern) return false;
  let end = false;
  let pat = pattern;
  if (pat.endsWith('$')) {
    end = true;
    pat = pat.slice(0, -1);
  }
  const body = pat.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp('^' + body + (end ? '$' : '')).test(pathname);
}

export function firstSegment(urlPath) {
  const cleaned = String(urlPath).replace(/\$$/, '').replace(/^\//, '');
  return cleaned.split('/')[0] || '';
}

function groupLabel(group) {
  return group.agents.join(', ') || '(no user-agent)';
}

function findGroup(groups, agent) {
  return groups.find((g) => g.agents.some((a) => a.toLowerCase() === agent.toLowerCase()));
}

function urlsForSegment(segment) {
  return [`/${segment}`, `/${segment}/`, `/${segment}/index.html`];
}

/**
 * @param {string} text robots.txt
 * @param {{ segments: string[], htmlFiles?: { urlPath: string, file: string, noindex: boolean }[] }} opts
 * @returns {string[]} error messages, empty when the file is clean
 */
export function checkRobots(text, { segments, htmlFiles = [] }) {
  const errors = [];
  const groups = parseRobots(text);
  const seen = new Set();

  for (const group of groups) {
    for (const rule of group.rules) {
      const seg = firstSegment(rule.path);
      if (!seg) continue;
      for (const other of segments) {
        if (other === seg || !other.startsWith(seg)) continue;
        const hit = urlsForSegment(other).find((url) => ruleMatches(rule.path, url));
        if (!hit) continue;
        const key = `${groupLabel(group)}|${rule.kind}|${rule.path}|${other}`;
        if (seen.has(key)) continue;
        seen.add(key);
        errors.push(
          `${rule.kind === 'disallow' ? 'Disallow' : 'Allow'}: ${rule.path} in the User-agent: ${groupLabel(group)} group matches ${hit}.\n` +
            `Robots paths are prefixes, so a /${seg} rule also applies to /${other} (a different room).\n` +
            `Close /${seg} with both of these lines, and do not use a bare /${seg} rule:\n` +
            `  Disallow: /${seg}$\n` +
            `  Disallow: /${seg}/`,
        );
      }
    }
  }

  const search = findGroup(groups, 'OAI-SearchBot');
  const star = findGroup(groups, '*');
  const preview = findGroup(groups, 'Twitterbot');
  if (!search) errors.push('robots.txt has no User-agent: OAI-SearchBot group. The AI-search group and User-agent: * must disallow the same paths.');
  if (!star) errors.push('robots.txt has no User-agent: * group. The AI-search group and User-agent: * must disallow the same paths.');
  if (search && star) {
    const searchPaths = search.rules.filter((r) => r.kind === 'disallow').map((r) => r.path);
    const starPaths = star.rules.filter((r) => r.kind === 'disallow').map((r) => r.path);
    const onlySearch = searchPaths.filter((p) => !starPaths.includes(p));
    const onlyStar = starPaths.filter((p) => !searchPaths.includes(p));
    if (onlySearch.length || onlyStar.length) {
      const parts = [];
      if (onlySearch.length) parts.push(`missing from User-agent: *: ${onlySearch.map((p) => `Disallow: ${p}`).join('; ')}`);
      if (onlyStar.length) parts.push(`missing from the AI-search group: ${onlyStar.map((p) => `Disallow: ${p}`).join('; ')}`);
      errors.push(
        `The AI-search group and User-agent: * disallow different paths (${parts.join('. ')}).\n` +
          'Add the same Disallow line to both groups. Only the link-preview group (Twitterbot and the other card bots) may differ, and only with an explicit Allow for a noindex page.',
      );
    }
  }

  if (star && preview) {
    for (const rule of star.rules.filter((r) => r.kind === 'disallow')) {
      const url = rule.path.endsWith('$') ? rule.path.slice(0, -1) : rule.path;
      const seg = firstSegment(rule.path);
      const covered = preview.rules.some((r) => firstSegment(r.path) === seg && ruleMatches(r.path, url));
      if (!covered) {
        errors.push(
          `User-agent: * disallows ${rule.path}, but the link-preview group does not mention /${seg}.\n` +
            `Add \`Disallow: ${rule.path}\` to the Twitterbot group, or \`Allow: /${seg}\` only when that page stays noindex.`,
        );
      }
    }
  }

  if (preview) {
    for (const rule of preview.rules.filter((r) => r.kind === 'allow' && firstSegment(r.path))) {
      const prefix = '/' + firstSegment(rule.path);
      for (const html of htmlFiles) {
        if (html.urlPath !== prefix && !html.urlPath.startsWith(prefix + '/')) continue;
        if (html.noindex) continue;
        errors.push(
          `Link-preview bots are allowed to read ${rule.path}, but ${html.file} has no noindex.\n` +
            'Add <meta name="robots" content="noindex"> or remove the Allow. Shared cards stay noindex.',
        );
      }
    }
  }

  return errors;
}

export function publicSegments(root = ROOT) {
  const dir = path.join(root, 'public');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name);
}

export function htmlUnderPublic(root = ROOT) {
  const dir = path.join(root, 'public');
  const out = [];
  const walk = (current) => {
    if (!fs.existsSync(current)) return;
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.html')) {
        const rel = '/' + path.relative(dir, full).split(path.sep).join('/');
        const body = fs.readFileSync(full, 'utf8');
        out.push({ urlPath: rel, file: path.relative(root, full).split(path.sep).join('/'), noindex: /\bnoindex\b/i.test(body) });
      }
    }
  };
  walk(dir);
  return out;
}

function argValue(flag) {
  const i = process.argv.indexOf(flag);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function main() {
  const file = argValue('--file') || path.join(ROOT, 'public', 'robots.txt');
  const root = argValue('--root') || ROOT;
  if (!fs.existsSync(file)) {
    console.error(`robots check: ${file} not found.`);
    process.exit(1);
  }
  const text = fs.readFileSync(file, 'utf8');
  const errors = checkRobots(text, {
    segments: publicSegments(root),
    htmlFiles: htmlUnderPublic(root),
  });
  if (errors.length) {
    console.error(`robots check failed (${errors.length}):\n`);
    for (const error of errors) console.error(`- ${error}\n`);
    process.exit(1);
  }
  console.log(`robots check ok (${path.relative(root, file) || file})`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main();
