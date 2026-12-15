#!/usr/bin/env node
// Dependency-free sanity checks for this static site:
// - every JSON file parses and every JS file passes `node --check`
// - HTML files have exactly one DOCTYPE, no empty href, no defer="true"
// - site-relative href/src targets exist
// - absolute https://munitos.github.io/... URLs used in HTML/JSON/XML/TXT
//   resolve to files that exist in this repository
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const abs = join(dir, entry.name);
    if (entry.isDirectory()) walk(abs, out);
    else if (entry.isFile()) out.push(abs);
  }
  return out;
}

const files = walk(root);
const rel = (abs) => relative(root, abs).split('\\').join('/');
const isFileUnderRoot = (posixPath) => {
  const clean = posixPath.replace(/^\/+/, '');
  if (clean.startsWith('../') || clean.includes('/../')) return false;
  const target = !clean ? 'index.html' : clean.endsWith('/') ? `${clean}index.html` : clean;
  const abs = join(root, target);
  return existsSync(abs) && statSync(abs).isFile();
};

const jsonFiles = files.filter((f) => extname(f) === '.json');
const jsFiles = files.filter((f) => ['.js', '.mjs', '.cjs'].includes(extname(f)));
const htmlFiles = files.filter((f) => extname(f) === '.html');
const urlScanFiles = files.filter((f) => ['.html', '.json', '.xml', '.txt'].includes(extname(f)));

for (const file of jsonFiles) {
  try {
    JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    errors.push(`${rel(file)}: invalid JSON (${error.message})`);
  }
}

for (const file of jsFiles) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || '').split('\n').slice(0, 3).join(' ');
    errors.push(`${rel(file)}: node --check failed (${detail})`);
  }
}

for (const file of htmlFiles) {
  const text = readFileSync(file, 'utf8');
  const name = rel(file);

  // Search-engine verification files (e.g. google*.html) are bare tokens, not pages.
  if (/<html[\s>]/i.test(text)) {
    const doctypes = text.match(/<!doctype[\s>]/gi) || [];
    if (doctypes.length !== 1) errors.push(`${name}: expected exactly 1 DOCTYPE, found ${doctypes.length}`);
  }

  if (/href\s*=\s*""/i.test(text)) errors.push(`${name}: empty href attribute`);
  if (/defer\s*=\s*"(?:true|false)"/i.test(text)) errors.push(`${name}: defer must be a bare boolean attribute`);

  for (const match of text.matchAll(/(?:href|src)\s*=\s*"([^"]*)"/gi)) {
    const url = match[1].trim();
    if (!url || url.startsWith('#') || url.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(url)) continue;
    const path = decodeURIComponent(url.split('#')[0].split('?')[0]);
    if (!path) continue;
    const target = path.startsWith('/')
      ? path
      : join('/', dirname(name), path).replaceAll('\\', '/');
    if (!isFileUnderRoot(target)) errors.push(`${name}: missing relative target "${url}"`);
  }
}

for (const file of urlScanFiles) {
  const text = readFileSync(file, 'utf8');
  for (const match of text.matchAll(/https:\/\/munitos\.github\.io([^"'\s<)\]]*)/gi)) {
    const path = match[1].split('#')[0].split('?')[0] || '/';
    if (!isFileUnderRoot(path)) errors.push(`${rel(file)}: absolute URL path "${path}" has no matching file`);
  }
}

if (errors.length) {
  console.error(`site check failed (${errors.length} problem${errors.length === 1 ? '' : 's'}):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log(
  `site check passed: ${jsonFiles.length} JSON, ${jsFiles.length} JS, ${htmlFiles.length} HTML files; ` +
  'all site-relative and absolute munitos.github.io targets resolve.'
);
