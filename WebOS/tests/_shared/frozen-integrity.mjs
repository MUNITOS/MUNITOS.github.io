import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

const DEFAULT_FROZEN_ROOTS = Object.freeze(['assets/css', 'assets/js/system', 'assets/js/pkg', 'assets/img']);
const HASH_ROW = /^([a-f0-9]{64})\s{2,}(.+)$/i;
const DEFAULT_DOCUMENT_FILES = Object.freeze(['help -f output v.2.9.1.txt']);

export async function inspectFrozenPaths(root, options = {}) {
  const manifestRelative = options.manifestPath || 'tests/config/frozen-paths.sha256';
  const frozenRoots = Array.isArray(options.frozenRoots) ? options.frozenRoots : DEFAULT_FROZEN_ROOTS;
  const manifest = await fs.readFile(path.join(root, manifestRelative), 'utf8');
  const expected = new Map();
  const invalidRows = [];
  const duplicatePaths = [];
  const unsafePaths = [];

  for (const [index, rawLine] of manifest.split(/\r?\n/).entries()) {
    const line = rawLine.trimEnd();
    if (!line.trim()) continue;
    const match = line.match(HASH_ROW);
    if (!match) {
      invalidRows.push({ line: index + 1, value: rawLine });
      continue;
    }
    const relative = match[2].trim();
    const normalized = path.posix.normalize(relative);
    if (relative.includes('\\') || path.posix.isAbsolute(relative) || normalized !== relative || normalized === '.' || normalized.startsWith('../')) {
      unsafePaths.push({ line: index + 1, path: relative });
      continue;
    }
    if (!frozenRoots.some(base => relative.startsWith(`${base}/`))) {
      unsafePaths.push({ line: index + 1, path: relative });
      continue;
    }
    if (expected.has(relative)) {
      duplicatePaths.push(relative);
      continue;
    }
    expected.set(relative, match[1].toLowerCase());
  }

  const actual = new Map();
  const symlinks = [];
  const walk = async relativeDirectory => {
    const absoluteDirectory = path.join(root, relativeDirectory);
    const entries = await fs.readdir(absoluteDirectory, { withFileTypes: true });
    for (const entry of entries) {
      const relative = path.posix.join(relativeDirectory, entry.name);
      const absolute = path.join(root, relative);
      if (entry.isSymbolicLink()) {
        symlinks.push(relative);
      } else if (entry.isDirectory()) {
        await walk(relative);
      } else if (entry.isFile()) {
        const bytes = await fs.readFile(absolute);
        actual.set(relative, createHash('sha256').update(bytes).digest('hex'));
      }
    }
  };

  for (const directory of frozenRoots) await walk(directory);

  const missing = [...expected.keys()].filter(file => !actual.has(file)).sort();
  const added = [...actual.keys()].filter(file => !expected.has(file)).sort();
  const changed = [...expected.keys()]
    .filter(file => actual.has(file) && actual.get(file) !== expected.get(file))
    .map(file => ({ path: file, expected: expected.get(file), actual: actual.get(file) }))
    .sort((a, b) => a.path.localeCompare(b.path));

  let documents = [];
  let documentsError = null;
  try {
    documents = await fs.readdir(path.join(root, 'documents'));
  } catch (error) {
    documentsError = String(error?.message || error);
  }

  const expectedDocuments = [...(Array.isArray(options.allowedDocuments) ? options.allowedDocuments : DEFAULT_DOCUMENT_FILES)].sort();
  const actualDocuments = [...documents].sort();
  const missingDocuments = expectedDocuments.filter(file => !actualDocuments.includes(file));
  const unexpectedDocuments = actualDocuments.filter(file => !expectedDocuments.includes(file));
  const documentsValid = documentsError === null && missingDocuments.length === 0 && unexpectedDocuments.length === 0;
  const pass = invalidRows.length === 0
    && duplicatePaths.length === 0
    && unsafePaths.length === 0
    && symlinks.length === 0
    && missing.length === 0
    && added.length === 0
    && changed.length === 0
    && documentsValid;

  return {
    pass,
    expectedFiles: expected.size,
    actualFiles: actual.size,
    invalidRows,
    duplicatePaths,
    unsafePaths,
    symlinks: symlinks.sort(),
    missing,
    added,
    changed,
    documentsValid,
    expectedDocuments,
    missingDocuments,
    unexpectedDocuments,
    documents,
    documentsError,
    frozenRoots: [...frozenRoots]
  };
}
