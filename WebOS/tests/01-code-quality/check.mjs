import fs from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { result } from '../_shared/assertions.mjs';
import { inspectComments } from './comments.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKIP_DIRS = new Set(['.git', 'node_modules', '.cache', 'reports']);
const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const CRITICAL_SCRIPT_ORDER = [
  'assets/js/system/bios/bios.js', 'assets/js/system/worker.js', 'assets/js/system/fs.js',
  'assets/js/system/Antivirus.js', 'assets/js/system/kernel.js',
  'assets/js/system/core.js', 'assets/js/system/ui.js', 'assets/js/system/commands.js'
];
const DESKTOP_TAIL = ['assets/js/script.js'];
const PROJECT_CONFIG_PATH = path.resolve(HERE, '../config/project.json');

async function walk(root, relative = '') {
  const base = path.join(root, relative);
  const entries = await fs.readdir(base, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.isDirectory() && SKIP_DIRS.has(entry.name)) continue;
    const rel = path.posix.join(relative.split(path.sep).join('/'), entry.name);
    if (entry.isDirectory()) files.push(...await walk(root, rel));
    else if (entry.isFile()) files.push(rel);
  }
  return files;
}

function cleanUrl(value) {
  const raw = String(value || '').trim();
  if (!raw || raw.startsWith('#') || /^(?:data:|https?:|mailto:|tel:|javascript:|blob:)/i.test(raw)) return null;
  return decodeURIComponent(raw.split(/[?#]/, 1)[0]);
}

function checkBalanced(source, opening, closing) {
  let depth = 0;
  let quote = null;
  let escaped = false;
  let comment = false;
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    const next = source[i + 1];
    if (comment) {
      if (ch === '*' && next === '/') { comment = false; i++; }
      continue;
    }
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '/' && next === '*') { comment = true; i++; continue; }
    if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
    if (ch === opening) depth++;
    else if (ch === closing) { depth--; if (depth < 0) return { ok: false, reason: `Unexpected ${closing}` }; }
  }
  return { ok: depth === 0 && !quote && !comment, reason: depth !== 0 ? `${depth} unclosed ${opening}` : quote ? 'Unclosed string' : comment ? 'Unclosed comment' : '' };
}

function parseHtml(source, file) {
  const findings = [];
  const ids = new Set();
  const refs = [];
  const scripts = [];
  const tagStack = [];
  const withoutComments = source.replace(/<!--[\s\S]*?-->/g, '');
  const tokenPattern = /<\/?([a-zA-Z][\w:-]*)\b([^<>]*?)\/?\s*>/g;
  let match;
  let htmlCount = 0, headCount = 0, bodyCount = 0;
  while ((match = tokenPattern.exec(withoutComments))) {
    const full = match[0];
    const name = match[1].toLowerCase();
    const attrs = match[2] || '';
    const closing = /^<\//.test(full);
    if (closing) {
      if (VOID_TAGS.has(name)) findings.push(`${file}: closing void tag </${name}>`);
      const last = tagStack.pop();
      if (last !== name) findings.push(`${file}: mismatched closing tag </${name}>${last ? `; expected </${last}>` : ''}`);
      continue;
    }
    if (name === 'html') htmlCount++;
    if (name === 'head') headCount++;
    if (name === 'body') bodyCount++;
    const idMatch = attrs.match(/\bid\s*=\s*(["'])(.*?)\1/i);
    if (idMatch) {
      const id = idMatch[2];
      if (ids.has(id)) findings.push(`${file}: duplicate id "${id}"`);
      ids.add(id);
    }
    const attrPattern = /\b(src|href|poster|data|srcset)\s*=\s*(?:(["'])(.*?)\2|([^\s>]+))/gi;
    let attr;
    while ((attr = attrPattern.exec(attrs))) {
      const attrName = attr[1].toLowerCase();
      const value = attr[3] ?? attr[4] ?? '';
      if (attrName === 'srcset') {
        for (const candidate of value.split(',')) {
          const target = cleanUrl(candidate.trim().split(/\s+/)[0]);
          if (target) refs.push({ target, base: path.posix.dirname(file), from: file, attr: attrName });
        }
      } else {
        const target = cleanUrl(value);
        if (target) refs.push({ target, base: path.posix.dirname(file), from: file, attr: attrName });
        if (name === 'script' && attrName === 'src') scripts.push(value.split(/[?#]/, 1)[0]);
      }
    }
    if (!VOID_TAGS.has(name) && !/\/\s*>$/.test(full)) tagStack.push(name);
  }
  if (htmlCount !== 1) findings.push(`${file}: expected exactly one <html>, found ${htmlCount}`);
  if (headCount !== 1) findings.push(`${file}: expected exactly one <head>, found ${headCount}`);
  if (bodyCount !== 1) findings.push(`${file}: expected exactly one <body>, found ${bodyCount}`);
  if (tagStack.length) findings.push(`${file}: unclosed tags ${tagStack.slice(-8).map(tag => `<${tag}>`).join(', ')}`);
  return { findings, refs, scripts };
}

function orderedSubsequence(actual, expected) {
  let index = 0;
  for (const item of actual) if (item === expected[index]) index++;
  return index === expected.length;
}

export async function runCodeQuality(root) {
  const findings = [];
  const informational = [];
  const projectConfig = JSON.parse(await fs.readFile(PROJECT_CONFIG_PATH, 'utf8'));
  const expectedVersion = String(projectConfig.version || '');
  const versionPattern = expectedVersion.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const files = await walk(root);
  const fileSet = new Set(files.map(value => value.replaceAll('\\', '/')));
  const htmlFiles = files.filter(file => file.endsWith('.html'));
  const jsFiles = files.filter(file => file.endsWith('.js'));
  const moduleFiles = files.filter(file => file.endsWith('.mjs'));
  const cssFiles = files.filter(file => file.endsWith('.css'));
  const jsonFiles = files.filter(file => file.endsWith('.json'));
  const refs = [];
  const commentAudit = await inspectComments(root);
  for (const item of commentAudit.findings) findings.push(`${item.file}:${item.line}: source comment is prohibited (${item.kind})`);
  let checkedHtml = 0, checkedJson = 0, checkedJs = 0, checkedCss = 0;
  for (const file of htmlFiles) {
    const source = await fs.readFile(path.join(root, file), 'utf8');
    const parsed = parseHtml(source, file);
    findings.push(...parsed.findings);
    refs.push(...parsed.refs);
    checkedHtml++;
    if (['index.html', 'terminal.html'].includes(file)) {
      if (!orderedSubsequence(parsed.scripts, CRITICAL_SCRIPT_ORDER)) findings.push(`${file}: critical runtime scripts are not loaded in the required BIOS → Worker → FileSystem → Antivirus → Kernel → Core → UI → Commands order`);
      if (file === 'index.html' && !orderedSubsequence(parsed.scripts, DESKTOP_TAIL)) findings.push('index.html: Windows shell manifest loader must be deferred after the system runtime');
      if (!new RegExp(`name=[\"']munitos-version[\"'][^>]*content=[\"']${versionPattern}[\"']|content=[\"']${versionPattern}[\"'][^>]*name=[\"']munitos-version[\"']`, 'i').test(source)) findings.push(`${file}: MUNITOS version metadata is missing or inconsistent`);
    }
  }

  for (const file of cssFiles) {
    const source = await fs.readFile(path.join(root, file), 'utf8');
    const braces = checkBalanced(source, '{', '}');
    if (!braces.ok) findings.push(`${file}: CSS block structure is invalid (${braces.reason})`);
    const urls = source.matchAll(/url\(\s*(["']?)(.*?)\1\s*\)/gi);
    for (const match of urls) {
      const target = cleanUrl(match[2]);
      if (target) refs.push({ target, base: path.posix.dirname(file), from: file, attr: 'css-url' });
    }
    checkedCss++;
  }

  for (const ref of refs) {
    const normalized = path.posix.normalize(path.posix.join(ref.base, ref.target));
    if (!fileSet.has(normalized)) findings.push(`${ref.from}: local ${ref.attr} reference does not exist: ${ref.target}`);
  }

  for (const file of jsonFiles) {
    try { JSON.parse(await fs.readFile(path.join(root, file), 'utf8')); }
    catch (error) { findings.push(`${file}: invalid JSON (${error.message})`); }
    checkedJson++;
  }

  for (const file of jsFiles) {
    const source = await fs.readFile(path.join(root, file), 'utf8');
    const checked = spawnSync(process.execPath, ['--check', path.join(root, file)], { encoding: 'utf8', timeout: 15_000 });
    if (checked.status !== 0) findings.push(`${file}: JavaScript syntax check failed (${(checked.stderr || checked.stdout || 'node --check failed').trim().split('\n').slice(-2).join(' ')})`);
    if (/^\s*(?:import\s.+?from\s|export\s+(?:default|\{|const|function|class))/m.test(source)) findings.push(`${file}: ES module syntax found in the classic-script runtime; verify the script-loading contract`);
    checkedJs++;
  }

  for (const file of moduleFiles) {
    const checked = spawnSync(process.execPath, ['--check', path.join(root, file)], { encoding: 'utf8', timeout: 15_000 });
    if (checked.status !== 0) findings.push(`${file}: JavaScript module syntax check failed (${(checked.stderr || checked.stdout || 'node --check failed').trim().split('\n').slice(-2).join(' ')})`);
    checkedJs++;
  }

  const coreFile = path.join(root, 'assets/js/system/core.js');
  const core = await fs.readFile(coreFile, 'utf8');
  if (!/commands:\s*Object\.freeze\(\{[\s\S]*?list:\s*\(\)\s*=>\s*Object\.freeze\(commandList\(\)/.test(core)) findings.push('assets/js/system/core.js: public MUNITOSCoreAPI.commands.list() contract not found');
  if (!/lifecycle:\s*Object\.freeze\(\{\s*boot:\s*initializeCore,\s*status:\s*getCoreLifecycleStatus/.test(core)) findings.push('assets/js/system/core.js: public lifecycle.boot/status contract not found');
  if (/MUNITOSUIAPI|MUNITOSUI\s*\./.test(core)) informational.push('Core contains UI-related identifiers; review only if they represent a direct ownership dependency.');

  for (const protectedPath of ['assets/js/pkg/test/test.js', 'assets/js/pkg/testdependent/testdependent.js']) {
    if (!fileSet.has(protectedPath)) findings.push(`Protected package source missing: ${protectedPath}`);
  }


  const summary = {
    scannedFiles: files.length,
    commentAudit: { files: commentAudit.files, findings: commentAudit.findings.length },
    htmlFiles: checkedHtml,
    cssFiles: checkedCss,
    javascriptFiles: checkedJs,
    jsonFiles: checkedJson,
    localReferences: refs.length,
    findings: findings.length,
    informational
  };
  return {
    status: findings.length ? 'FAIL' : 'PASS',
    summary: `Read-only code quality scan: ${findings.length} finding(s) across ${files.length} project files.`,
    metrics: summary,
    findings,
    informational,
    counts: { PASS: findings.length ? 0 : 1, FAIL: findings.length ? 1 : 0, SKIP: 0, BLOCKED: 0 }
  };
}
