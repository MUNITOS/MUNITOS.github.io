import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { inspectFrozenPaths } from '../../_shared/frozen-integrity.mjs';
import { result } from '../../_shared/assertions.mjs';

const FROZEN_ROOTS = ['assets/css', 'assets/js/system', 'assets/js/pkg', 'assets/img'];
const hash = value => createHash('sha256').update(value).digest('hex');

async function fixture() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'munitos-integrity-'));
  for (const directory of [...FROZEN_ROOTS, 'documents']) await fs.mkdir(path.join(root, directory), { recursive: true });
  await fs.writeFile(path.join(root, 'documents', 'help -f output v.2.9.1.txt'), 'help -f fixture\napt remove PACKAGE\npkg remove PACKAGE\n');
  const files = new Map([
    ['assets/css/style.css', Buffer.from('body{color:white}')],
    ['assets/js/system/bios/bios.js', Buffer.from('globalThis.BIOS=true')],
    ['assets/js/system/kernel.js', Buffer.from('globalThis.KERNEL=true')],
    ['assets/js/pkg/base.js', Buffer.from('globalThis.PKG=true')],
    ['assets/img/icon.bin', Buffer.from([0, 1, 2, 255])]
  ]);
  for (const [relative, bytes] of files) {
    await fs.mkdir(path.dirname(path.join(root, relative)), { recursive: true });
    await fs.writeFile(path.join(root, relative), bytes);
  }
  const writeManifest = async rows => fs.writeFile(path.join(root, 'manifest.sha256'), `${rows.join('\n')}\n`);
  const rows = [...files].map(([relative, bytes]) => `${hash(bytes)}  ${relative}`);
  await writeManifest(rows);
  return { root, files, rows, writeManifest, close: () => fs.rm(root, { recursive: true, force: true }) };
}

async function check(id, summary, operation) {
  let details = {};
  let passed = false;
  try { details = await operation(); passed = true; }
  catch (error) { details = { error: String(error?.stack || error) }; }
  return result(id, passed ? 'PASS' : 'FAIL', passed ? summary : `${summary} (regression detected)`, details);
}

export async function runIntegrityContracts(root) {
  const outcomes = [];
  const verify = rootPath => inspectFrozenPaths(rootPath, { manifestPath: 'manifest.sha256', frozenRoots: FROZEN_ROOTS });

  outcomes.push(await check('integrity:clean-snapshot', 'A complete, unchanged SHA-256 snapshot is accepted.', async () => {
    const test = await fixture();
    try {
      const report = await verify(test.root);
      if (!report.pass || report.expectedFiles !== 5 || report.actualFiles !== 5) throw new Error(JSON.stringify(report));
      return { expectedFiles: report.expectedFiles, actualFiles: report.actualFiles };
    } finally { await test.close(); }
  }));

  outcomes.push(await check('integrity:modified-file-detected', 'Changing one protected file produces an explicit hash mismatch.', async () => {
    const test = await fixture();
    try {
      await fs.writeFile(path.join(test.root, 'assets/css/style.css'), 'body{color:black}');
      const report = await verify(test.root);
      if (report.pass || report.changed.length !== 1 || report.changed[0].path !== 'assets/css/style.css') throw new Error(JSON.stringify(report));
      return { changed: report.changed };
    } finally { await test.close(); }
  }));

  outcomes.push(await check('integrity:system-and-pkg-are-protected', 'System and package runtime files are included in the immutable snapshot.', async () => {
    const test = await fixture();
    try {
      await fs.writeFile(path.join(test.root, 'assets/js/system/kernel.js'), 'globalThis.KERNEL=false');
      const report = await verify(test.root);
      if (report.pass || !report.changed.some(item => item.path === 'assets/js/system/kernel.js')) throw new Error(JSON.stringify(report));
      await fs.writeFile(path.join(test.root, 'assets/js/system/kernel.js'), 'globalThis.KERNEL=true');
      await fs.writeFile(path.join(test.root, 'assets/js/pkg/base.js'), 'globalThis.PKG=false');
      const second = await verify(test.root);
      if (second.pass || !second.changed.some(item => item.path === 'assets/js/pkg/base.js')) throw new Error(JSON.stringify(second));
      return { protectedRoots: ['assets/js/system', 'assets/js/pkg'], systemChangeDetected: true, pkgChangeDetected: true };
    } finally { await test.close(); }
  }));

  outcomes.push(await check('integrity:added-file-detected', 'An unlisted protected file is reported as an added path.', async () => {
    const test = await fixture();
    try {
      await fs.writeFile(path.join(test.root, 'assets/img/new.bin'), 'new');
      const report = await verify(test.root);
      if (report.pass || !report.added.includes('assets/img/new.bin')) throw new Error(JSON.stringify(report));
      return { added: report.added };
    } finally { await test.close(); }
  }));

  outcomes.push(await check('integrity:missing-file-detected', 'Deleting a listed protected file is reported as missing.', async () => {
    const test = await fixture();
    try {
      await fs.rm(path.join(test.root, 'assets/img/icon.bin'));
      const report = await verify(test.root);
      if (report.pass || !report.missing.includes('assets/img/icon.bin')) throw new Error(JSON.stringify(report));
      return { missing: report.missing };
    } finally { await test.close(); }
  }));

  outcomes.push(await check('integrity:malformed-row-rejected', 'Malformed hash rows are rejected rather than silently ignored.', async () => {
    const test = await fixture();
    try {
      await test.writeManifest([...test.rows, `not-a-hash  assets/css/bad.css`]);
      const report = await verify(test.root);
      if (report.pass || report.invalidRows.length !== 1) throw new Error(JSON.stringify(report));
      return { invalidRows: report.invalidRows };
    } finally { await test.close(); }
  }));

  outcomes.push(await check('integrity:duplicate-path-rejected', 'Duplicate manifest paths are reported as an error.', async () => {
    const test = await fixture();
    try {
      await test.writeManifest([...test.rows, test.rows[0]]);
      const report = await verify(test.root);
      if (report.pass || report.duplicatePaths.length !== 1) throw new Error(JSON.stringify(report));
      return { duplicatePaths: report.duplicatePaths };
    } finally { await test.close(); }
  }));

  outcomes.push(await check('integrity:path-traversal-rejected', 'Manifest paths cannot escape the protected directory roots.', async () => {
    const test = await fixture();
    try {
      await test.writeManifest([...test.rows, `${hash('outside')}  assets/css/../../outside.txt`]);
      const report = await verify(test.root);
      if (report.pass || report.unsafePaths.length !== 1) throw new Error(JSON.stringify(report));
      return { unsafePaths: report.unsafePaths };
    } finally { await test.close(); }
  }));

  outcomes.push(await check('integrity:untrusted-root-rejected', 'Manifest entries outside the frozen roots are rejected.', async () => {
    const test = await fixture();
    try {
      await test.writeManifest([...test.rows, `${hash('outside')}  tests/package.json`]);
      const report = await verify(test.root);
      if (report.pass || report.unsafePaths.length !== 1) throw new Error(JSON.stringify(report));
      return { unsafePaths: report.unsafePaths };
    } finally { await test.close(); }
  }));

  outcomes.push(await check('integrity:symlink-rejected', 'Symbolic links inside protected roots are detected.', async () => {
    const test = await fixture();
    try {
      await fs.symlink(path.join(test.root, 'assets/css/style.css'), path.join(test.root, 'assets/img/linked.css'));
      const report = await verify(test.root);
      if (report.pass || !report.symlinks.includes('assets/img/linked.css')) throw new Error(JSON.stringify(report));
      return { symlinks: report.symlinks };
    } finally { await test.close(); }
  }));

  outcomes.push(await check('integrity:documents-output-whitelist', 'The release documents directory contains the required help output and rejects unrelated files.', async () => {
    const test = await fixture();
    try {
      const clean = await verify(test.root);
      if (!clean.pass || !clean.documentsValid || clean.expectedDocuments.length !== 1) throw new Error(JSON.stringify(clean));
      await fs.writeFile(path.join(test.root, 'documents', 'leftover.txt'), 'unexpected');
      const report = await verify(test.root);
      if (report.pass || report.documentsValid || !report.unexpectedDocuments.includes('leftover.txt')) throw new Error(JSON.stringify(report));
      return { expectedDocuments: clean.expectedDocuments, unexpectedDocuments: report.unexpectedDocuments };
    } finally { await test.close(); }
  }));

  outcomes.push(await check('integrity:documents-output-required', 'The requested help output file cannot be silently omitted.', async () => {
    const test = await fixture();
    try {
      await fs.rm(path.join(test.root, 'documents', 'help -f output v.2.9.1.txt'));
      const report = await verify(test.root);
      if (report.pass || report.documentsValid || !report.missingDocuments.includes('help -f output v.2.9.1.txt')) throw new Error(JSON.stringify(report));
      return { missingDocuments: report.missingDocuments };
    } finally { await test.close(); }
  }));

  outcomes.push(await check('integrity:documents-directory-required', 'A missing documents directory is rejected.', async () => {
    const test = await fixture();
    try {
      await fs.rm(path.join(test.root, 'documents'), { recursive: true, force: true });
      const report = await verify(test.root);
      if (report.pass || report.documentsValid || !report.documentsError) throw new Error(JSON.stringify(report));
      return { documentsError: report.documentsError };
    } finally { await test.close(); }
  }));

  const actual = await inspectFrozenPaths(root);
  outcomes.push(result('integrity:release-snapshot-current', actual.pass ? 'PASS' : 'FAIL',
    actual.pass ? `The MUNITOS release snapshot covers all ${actual.actualFiles} protected files.` : 'The current MUNITOS release snapshot does not match the protected files.', actual));
  return outcomes;
}
