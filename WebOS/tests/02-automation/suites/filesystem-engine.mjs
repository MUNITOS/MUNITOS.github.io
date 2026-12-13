import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import { TextEncoder, TextDecoder } from 'node:util';
import { Blob } from 'node:buffer';
import { result, normalizeError } from '../../_shared/assertions.mjs';

class MemoryStorage {
  #values = new Map();
  get length() { return this.#values.size; }
  key(index) { return [...this.#values.keys()][index] ?? null; }
  getItem(key) { return this.#values.has(String(key)) ? this.#values.get(String(key)) : null; }
  setItem(key, value) { this.#values.set(String(key), String(value)); }
  removeItem(key) { this.#values.delete(String(key)); }
  clear() { this.#values.clear(); }
}

export async function runFilesystemEngineContracts(root) {
  const outcomes = [];
  const manifestPath = path.join(root, 'assets/js/system/vfs.json');
  const sourcePath = path.join(root, 'assets/js/system/fs.js');
  const [manifest, source] = await Promise.all([
    fs.readFile(manifestPath, 'utf8'),
    fs.readFile(sourcePath, 'utf8')
  ]);
  let identity = { uid: 1000, euid: 1000, gid: 1000, egid: 1000, groups: [1000], username: 'munitos' };
  const sandbox = {
    console,
    URL,
    URLSearchParams,
    Date,
    Map,
    Set,
    WeakMap,
    WeakSet,
    Promise,
    Object,
    Array,
    String,
    Number,
    Boolean,
    RegExp,
    Error,
    TypeError,
    RangeError,
    Math,
    JSON,
    BigInt,
    Symbol,
    Reflect,
    Proxy,
    Uint8Array,
    Uint8ClampedArray,
    Uint16Array,
    Uint32Array,
    Int8Array,
    Int16Array,
    Int32Array,
    Float32Array,
    Float64Array,
    ArrayBuffer,
    DataView,
    TextEncoder,
    TextDecoder,
    Blob,
    crypto: webcrypto,
    localStorage: new MemoryStorage(),
    sessionStorage: new MemoryStorage(),
    navigator: { hardwareConcurrency: 4, deviceMemory: 8, userAgent: 'MUNITOS isolated QA runtime' },
    location: { href: 'http://munitos-qa.invalid/index.html', origin: 'http://munitos-qa.invalid', protocol: 'http:' },
    document: {
      currentScript: { src: 'http://munitos-qa.invalid/assets/js/system/fs.js?v=2.9.1' },
      baseURI: 'http://munitos-qa.invalid/'
    },
    fetch: async input => {
      const url = String(input);
      if (!url.includes('/assets/js/system/vfs.json')) throw new Error(`Unexpected filesystem manifest request: ${url}`);
      return { ok: true, status: 200, text: async () => manifest, json: async () => JSON.parse(manifest) };
    },
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    queueMicrotask,
    structuredClone,
    atob: value => Buffer.from(value, 'base64').toString('binary'),
    btoa: value => Buffer.from(value, 'binary').toString('base64')
  };

  vm.createContext(sandbox, { name: 'munitos-filesystem-isolated-qa' });
  let api;
  let lifecycle;
  let testRoot;
  const push = (id, passed, summary, details = {}) => outcomes.push(result(id, passed ? 'PASS' : 'FAIL', summary, details));
  try {
    vm.runInContext(source, sandbox, { filename: 'assets/js/system/fs.js', timeout: 15000 });
    api = sandbox.MUNITOSFileSystemAPI;
    const expectedPublicApi = ['initialize', 'normalizePath', 'resolve', 'read', 'write', 'append', 'createFile', 'createDirectory', 'copy', 'move', 'rename', 'remove', 'list', 'stat', 'exists', 'search', 'watch', 'stats', 'snapshot', 'restoreSnapshot', 'dispose'].sort();
    const actualPublicApi = Object.keys(api || {}).sort();
    const publicApiStable = Boolean(api && JSON.stringify(actualPublicApi) === JSON.stringify(expectedPublicApi)
      && typeof api.initialize === 'function' && typeof api.createFile === 'function' && typeof api.snapshot === 'function');
    push('filesystem:public-api', publicApiStable,
      'The filesystem exposes the reviewed 21-method public contract without accidental API growth or duplicate aliases.',
      { expectedCount: expectedPublicApi.length, actualCount: actualPublicApi.length, expectedPublicApi, actualPublicApi });
    if (!api) throw new Error('MUNITOSFileSystemAPI was not registered.');

    sandbox.localStorage.setItem('munitos-qa-storage-key', 'must-be-removed');
    lifecycle = api.initialize();
    await lifecycle.ready();
    sandbox[Symbol.for('MUNITOS.fs.internal')].system.bindAccessContextProvider(() => identity);
    const readyState = lifecycle.status();
    push('filesystem:lifecycle-ready', readyState === 'ready', `Filesystem lifecycle reached ${readyState}.`, { lifecycle: readyState });
    if (readyState !== 'ready') throw new Error(`Filesystem did not become ready (state: ${readyState}).`);

    identity = { uid: 0, euid: 0, gid: 0, egid: 0, groups: [0], username: 'root' };
    api.createFile('/root/ReadMe.txt', 'obsolete explanation from a previous release');
    const legacyWithReadMe = await api.snapshot();
    identity = { uid: 0, euid: 0, gid: 0, egid: 0, groups: [0], username: 'root' };
    const migratedLegacySnapshot = await api.restoreSnapshot(legacyWithReadMe);
    identity = { uid: 1000, euid: 1000, gid: 1000, egid: 1000, groups: [1000], username: 'munitos' };
    const obsoleteRootReadMePurged = migratedLegacySnapshot === true && !api.exists('/root/ReadMe.txt');
    push('filesystem:legacy-root-readme-removed-on-migration', obsoleteRootReadMePurged, 'A saved VFS from an earlier release is migrated without retaining the obsolete root explanation file.', { migrated: migratedLegacySnapshot, existsAfterMigration: api.exists('/root/ReadMe.txt') });

    const statCachePath = '/home/munitos/.qa-vfs-stats-cache';
    const statsBeforeMutation = api.stats();
    let statsAfterCreate = null;
    let statsAfterWrite = null;
    let statsAfterRemove = null;
    let statsCacheInvalidation = false;
    try {
      api.createFile(statCachePath, 'x');
      statsAfterCreate = api.stats();
      api.write(statCachePath, 'longer-content');
      statsAfterWrite = api.stats();
      api.remove(statCachePath);
      statsAfterRemove = api.stats();
      statsCacheInvalidation = statsAfterCreate.nodes === statsBeforeMutation.nodes + 1
        && statsAfterCreate.bytes === statsBeforeMutation.bytes + 1
        && statsAfterWrite.nodes === statsAfterCreate.nodes
        && statsAfterWrite.bytes === statsBeforeMutation.bytes + 'longer-content'.length
        && statsAfterRemove.nodes === statsBeforeMutation.nodes
        && statsAfterRemove.bytes === statsBeforeMutation.bytes;
    } finally {
      try { if (api.exists(statCachePath)) api.remove(statCachePath); } catch { }
    }
    push('filesystem:stats-cache-invalidated-on-mutation', statsCacheInvalidation,
      'Cached filesystem node and byte totals are invalidated after create, write and remove mutations.',
      { before: statsBeforeMutation, afterCreate: statsAfterCreate, afterWrite: statsAfterWrite, afterRemove: statsAfterRemove });

    const stats = api.stats();
    const hasRoot = api.exists('/') === true;
    const hasHome = api.exists('/home/munitos') === true;
    const linuxRoots = ['/bin', '/boot', '/dev', '/etc', '/home', '/lib', '/proc', '/root', '/run', '/sbin', '/sys', '/tmp', '/usr', '/var'];
    const hasLinuxHierarchy = linuxRoots.every(item => api.exists(item));
    push('filesystem:manifest-hydration', hasRoot && hasHome && hasLinuxHierarchy, 'The VFS manifest hydrated the canonical Linux-like directory hierarchy.', { stats, hasRoot, hasHome, hasLinuxHierarchy });
    const usrMergeLinks = [
        ['/bin', '/usr/bin', 'usr/bin'],
        ['/sbin', '/usr/sbin', 'usr/sbin'],
        ['/lib', '/usr/lib', 'usr/lib'],
        ['/lib64', '/usr/lib64', 'usr/lib64'],
        ['/var/run', '/run', '/run'],
        ['/var/lock', '/run/lock', '/run/lock']
    ];
    const usrMergeValid = usrMergeLinks.every(([link, targetPath, storedTarget]) => {
        const node = api.stat(link);
        return node?.kind === 'symlink' && node.target === storedTarget && api.exists(targetPath);
    });
    push('filesystem:linux-usr-merge-symlinks', usrMergeValid, 'The common usr-merged Linux aliases are symlinks to their canonical directories.', { links: usrMergeLinks, usrMergeValid, actual: usrMergeLinks.map(([link]) => api.stat(link)) });
    const fhsDirectories = ['/usr/games', '/usr/libexec', '/usr/src', '/usr/local/games', '/usr/local/include', '/usr/local/libexec', '/usr/local/man'];
    const fhsDirectoriesValid = fhsDirectories.every(path => api.stat(path)?.kind === 'dir');
    const osReleaseLink = api.stat('/etc/os-release');
    const osReleaseValid = osReleaseLink?.kind === 'symlink' && osReleaseLink.target === '../usr/lib/os-release'
        && api.stat('/usr/lib/os-release')?.kind === 'file' && /PRETTY_NAME=/.test(api.read('/etc/os-release') || '');
    push('filesystem:linux-fhs-common-usr-layout', fhsDirectoriesValid && osReleaseValid,
        'Common /usr and /usr/local directories exist and /etc/os-release resolves to /usr/lib/os-release.',
        { fhsDirectories, fhsDirectoriesValid, osReleaseLink, osReleaseValid });
    const manifestSourceText = JSON.stringify(JSON.parse(manifest));
    const obsoletePlaceholders = ['/home/munitos/README.txt', '/usr/local/bin/README.txt', '/var/log/munitos/README.txt', '/usr/share/munitos/About.legacy-2.txt'];
    const obsoletePathsAbsent = obsoletePlaceholders.every(path => !api.exists(path));
    const staleIdentityReferenceAbsent = !manifestSourceText.includes('/etc/munitos/security') && !manifestSourceText.includes('/etc/munitos/kernel');
    push('filesystem:linux-layout-no-legacy-placeholders', obsoletePathsAbsent && staleIdentityReferenceAbsent,
        'The active filesystem manifest omits obsolete compatibility README files and stale references to the former product-specific system tree.',
        { obsoletePlaceholders, obsoletePathsAbsent, staleIdentityReferenceAbsent });

    const requiredLinuxFiles = ['/etc/passwd', '/etc/group', '/etc/shadow', '/etc/gshadow', '/etc/hostname', '/etc/hosts', '/etc/os-release'];
    const linuxFilesPresent = requiredLinuxFiles.every(item => api.exists(item));
    const legacyIdentityAbsent = !['/etc/munitos/users.json', '/etc/munitos/identity.json', '/etc/munitos/accounts.json', '/etc/munitos/security.json'].some(item => api.exists(item));
    identity = { uid: 0, euid: 0, gid: 0, egid: 0, groups: [0, 10, 42], username: 'root' };
    const passwdText = api.read('/etc/passwd');
    const groupText = api.read('/etc/group');
    const shadowText = api.read('/etc/shadow');
    const passwdValid = /^root:x:0:0:[^:\r\n]*:\/root:\/bin\/sh$/m.test(passwdText) && /^munitos:x:1000:1000:[^:\r\n]*:\/home\/munitos:\/bin\/sh$/m.test(passwdText);
    const groupValid = /^wheel:x:10:root$/m.test(groupText) && /^sudo:x:27:munitos$/m.test(groupText);
    const shadowValid = /^root:sha256\$[a-f0-9]{64}:\d+:\d+:\d+:\d*:/im.test(shadowText) && /^munitos:sha256\$[a-f0-9]{64}:\d+:\d+:\d+:\d*:/im.test(shadowText);
    push('filesystem:linux-account-databases', linuxFilesPresent && legacyIdentityAbsent && passwdValid && groupValid && shadowValid, 'Account identity is stored in POSIX passwd/group/shadow files and obsolete branded JSON identity paths are absent.', { requiredLinuxFiles, linuxFilesPresent, legacyIdentityAbsent, passwdValid, groupValid, shadowValid });
    identity = { uid: 1000, euid: 1000, gid: 1000, egid: 1000, groups: [1000, 100, 27], username: 'munitos' };
    const originalShadowForUser = api.read('/etc/shadow');
    const originalGshadowForUser = api.read('/etc/gshadow');
    const internalFilesystemApi = sandbox[Symbol.for('MUNITOS.fs.internal')]?.api;
    const shadowSymlinkPath = '/home/munitos/.qa-shadow-link';
    const shadowCopyPath = '/home/munitos/.qa-shadow-copy';
    let unrestrictedCredentialAccess = false;
    let protectedCredentialDeletion = false;
    let protectedParentDeletion = false;
    try {
      api.write('/etc/shadow', `${originalShadowForUser}# non-root VFS write regression\n`);
      api.write('/etc/gshadow', `${originalGshadowForUser}# non-root VFS write regression\n`);
      internalFilesystemApi?.link('/etc/shadow', shadowSymlinkPath, true);
      api.copy(shadowSymlinkPath, shadowCopyPath);
      const archive = internalFilesystemApi?.archive?.create([shadowCopyPath]);
      unrestrictedCredentialAccess = api.read('/etc/shadow').includes('non-root VFS write regression')
        && api.read('/etc/gshadow').includes('non-root VFS write regression')
        && api.read(shadowSymlinkPath).includes('non-root VFS write regression')
        && api.read(shadowCopyPath).includes('non-root VFS write regression')
        && archive instanceof Uint8Array;
      try { api.remove('/etc/shadow'); } catch (error) { protectedCredentialDeletion = /FS_PROTECTED_NODE/.test(String(error?.message || error)); }
      try { api.remove('/etc', { recursive: true }); } catch (error) { protectedParentDeletion = /FS_PROTECTED_NODE/.test(String(error?.message || error)); }
    } finally {
      api.write('/etc/shadow', originalShadowForUser);
      api.write('/etc/gshadow', originalGshadowForUser);
      try { if (api.exists(shadowSymlinkPath)) api.remove(shadowSymlinkPath); } catch { }
      try { if (api.exists(shadowCopyPath)) api.remove(shadowCopyPath); } catch { }
    }
    push('filesystem:unrestricted-vfs-access-with-delete-protection', unrestrictedCredentialAccess && protectedCredentialDeletion && protectedParentDeletion,
      'Authenticated users can read, write, copy and archive system files; only deletion of seeded files or a directory containing protected descendants is blocked.',
      { unrestrictedCredentialAccess, protectedCredentialDeletion, protectedParentDeletion });

    const seedIdentity = api.stat('/etc/passwd');
    const seedDeleteDenied = (() => { try { api.remove('/etc/passwd'); return false; } catch (error) { return /FS_PROTECTED_NODE/.test(String(error?.message || error)); } })();
    const seedProtectionMetadata = seedIdentity?.origin === 'system' && seedIdentity?.protected === true && seedDeleteDenied;
    push('filesystem:seed-origin-and-protection-metadata', seedProtectionMetadata,
      'VFS seed nodes expose explicit origin/protected metadata and cannot be deleted.',
      { origin: seedIdentity?.origin, protected: seedIdentity?.protected, deleteDenied: seedDeleteDenied });

    const dynamicHostname = '/var/log/munitos/MUNITOS.log';
    const internalVariablesApi = sandbox[Symbol.for('MUNITOS.fs.internal')]?.api;
    const hostnameBefore = internalVariablesApi?.getVariable?.('system.hostname');
    let liveVariablePassed = false;
    try {
      const result = internalVariablesApi?.setVariable?.('system.hostname', 'QA-HOST');
      liveVariablePassed = result?.renamed >= 1
        && api.exists('/var/log/munitos/QA-HOST.log')
        && !api.exists(dynamicHostname)
        && api.read('/etc/hostname') === 'QA-HOST'
        && api.read('/var/log/munitos/QA-HOST.log').includes('QA-HOST');
    } finally {
      if (hostnameBefore) internalVariablesApi?.setVariable?.('system.hostname', hostnameBefore);
    }
    push('filesystem:live-variable-name-and-content-expansion', liveVariablePassed,
      'Declared VFS variables can drive live filenames and file contents; changing the variable atomically updates the actual tree path and read result.',
      { hostnameBefore, dynamicPath: dynamicHostname, changedPathExists: api.exists('/var/log/munitos/MUNITOS-runtime.log') });

    const primaryUsernameBefore = internalVariablesApi?.getVariable?.('system.primaryUsername');
    let liveDirectoryNamePassed = false;
    try {
      const directoryResult = internalVariablesApi?.setVariable?.('system.primaryUsername', 'QAUSER');
      liveDirectoryNamePassed = Number(directoryResult?.renamed || 0) >= 1
        && api.exists('/home/QAUSER')
        && !api.exists('/home/munitos')
        && api.stat('/home/QAUSER')?.kind === 'dir';
    } finally {
      if (primaryUsernameBefore) internalVariablesApi?.setVariable?.('system.primaryUsername', primaryUsernameBefore);
    }
    push('filesystem:live-variable-directory-name-expansion', liveDirectoryNamePassed,
      'A directory node name can reference a live VFS variable; changing the variable renames the real directory node and restoring it returns the original path.',
      { primaryUsernameBefore, renamedDirectoryExists: api.exists('/home/QAUSER'), restoredDirectoryExists: api.exists('/home/munitos') });

    const homeBefore = internalVariablesApi?.getVariable?.('system.home');
    let liveSymlinkTargetPassed = false;
    let liveSymlinkTargetDetails = null;
    try {
      internalVariablesApi?.setVariable?.('system.primaryUsername', 'QAUSER');
      internalVariablesApi?.setVariable?.('system.home', '/home/QAUSER');
      const windowsDesktop = '/mnt/c/Users/QAUSER/Desktop/File Explorer.desktop';
      const targetStat = api.stat('/mnt/c/Users/QAUSER/Desktop');
      const targetContent = (() => { try { return api.read(windowsDesktop); } catch (error) { return String(error?.message || error); } })();
      liveSymlinkTargetPassed = api.exists(windowsDesktop)
        && targetContent.includes('ApplicationId=fileexplorer')
        && targetStat?.kind === 'symlink';
      liveSymlinkTargetDetails = { primary: internalVariablesApi?.getVariable?.('system.primaryUsername'), home: internalVariablesApi?.getVariable?.('system.home'), windowsProfile: api.exists('/mnt/c/Users/QAUSER'), folderStat: targetStat, fileExists: api.exists(windowsDesktop), targetContent: String(targetContent).slice(0,120), linkSnapshot: api.stat('/mnt/c/Users/QAUSER/Desktop') };
    } finally {
      if (homeBefore) internalVariablesApi?.setVariable?.('system.home', homeBefore);
      if (primaryUsernameBefore) internalVariablesApi?.setVariable?.('system.primaryUsername', primaryUsernameBefore);
    }
    push('filesystem:live-variable-symlink-target', liveSymlinkTargetPassed,
      'Windows profile folders are VFS symlinks whose targets use a live primary-user variable; reads through C: resolve to the canonical Linux home without duplicate files.',
      { liveSymlinkTargetPassed, details: liveSymlinkTargetDetails, profileRestored: api.exists('/mnt/c/Users/munitos/Desktop/File Explorer.desktop') });

    let windowsHomeAliasSharedData = false;
    const windowsAliasPath = 'C:\\Users\\QAUSER\\Desktop\\VFS Alias Integration.txt';
    const canonicalAliasPath = '/home/QAUSER/Desktop/VFS Alias Integration.txt';
    try {
      internalVariablesApi?.setVariable?.('system.primaryUsername', 'QAUSER');
      internalVariablesApi?.setVariable?.('system.home', '/home/QAUSER');
      api.createFile(windowsAliasPath, 'Single canonical VFS file');
      windowsHomeAliasSharedData = api.exists(canonicalAliasPath)
        && api.read(canonicalAliasPath) === 'Single canonical VFS file'
        && api.read(windowsAliasPath) === api.read(canonicalAliasPath);
    } catch { windowsHomeAliasSharedData = false; }
    finally {
      try { if (api.exists(canonicalAliasPath)) api.remove(canonicalAliasPath); } catch { }
      if (homeBefore) internalVariablesApi?.setVariable?.('system.home', homeBefore);
      if (primaryUsernameBefore) internalVariablesApi?.setVariable?.('system.primaryUsername', primaryUsernameBefore);
    }
    push('filesystem:windows-profile-alias-shares-canonical-linux-data', windowsHomeAliasSharedData,
      'Creating a file through C:\\Users\\... writes the same canonical VFS node exposed under /home/{username}, with no duplicated profile data.',
      { windowsAliasPath, canonicalAliasPath, windowsHomeAliasSharedData });

    const posixSpecialName = '/tmp/CON:file\\name ';
    let posixSpecialNamesSupported = false;
    try {
      api.createFile(posixSpecialName, 'POSIX names are not Windows-normalized');
      posixSpecialNamesSupported = api.exists(posixSpecialName) && api.read(posixSpecialName) === 'POSIX names are not Windows-normalized';
    } catch { posixSpecialNamesSupported = false; }
    finally { try { if (api.exists(posixSpecialName)) api.remove(posixSpecialName); } catch { } }
    const windowsDriveResolved = api.normalizePath('C:\\Windows\\System32') === '/mnt/c/Windows/System32';
    let windowsReservedNameRejected = false;
    try { api.createFile('/mnt/c/Windows/System32/CON', 'invalid'); } catch (error) { windowsReservedNameRejected = /FS_WINDOWS_NAME_INVALID|FS_NAME_INVALID|EINVAL/.test(String(error?.message || error)); }
    push('filesystem:posix-and-windows-path-adapters', posixSpecialNamesSupported && windowsDriveResolved && windowsReservedNameRejected,
      'POSIX names retain colons, backslashes and trailing spaces; Windows drive paths resolve to /mnt/c and Windows-reserved names are rejected only inside that volume.',
      { posixSpecialNamesSupported, windowsDriveResolved, windowsReservedNameRejected });

    const snapshotWithTree = await api.snapshot();
    const parsedSnapshot = JSON.parse(snapshotWithTree);
    push('filesystem:nested-vfs-manifest-and-snapshot', JSON.parse(manifest).format === 'MUNITOS.FS.Tree' && Array.isArray(JSON.parse(manifest).root.children) && !Array.isArray(JSON.parse(manifest).entries) && parsedSnapshot.schema === 7 && parsedSnapshot.root?.children,
      'The shipped VFS manifest is a nested tree; runtime snapshots serialize the compiled tree and retain VFS schema 7.',
      { manifestFormat: JSON.parse(manifest).format, manifestSchema: JSON.parse(manifest).schema, snapshotSchema: parsedSnapshot.schema, topLevelChildren: Object.keys(parsedSnapshot.root?.children || {}).length });


    const legacyUserFile = '/home/munitos/Documents/QA-Legacy-Snapshot-Preservation.txt';
    let legacySnapshotMigrationPassed = false;
    try {
      api.createFile(legacyUserFile, 'Preserve user data from legacy schema 6.');
      const legacySnapshot = JSON.parse(await api.snapshot());
      legacySnapshot.schema = 6;
      const removeSnapshotNode = (rootNode, absolutePath) => {
        const parts = absolutePath.split('/').filter(Boolean);
        let parent = rootNode;
        for (const part of parts.slice(0, -1)) {
          parent = parent?.children?.[part];
          if (!parent) return false;
        }
        return Boolean(parent?.children && delete parent.children[parts.at(-1)]);
      };
      removeSnapshotNode(legacySnapshot.root, '/etc/munitos/bios.json');
      const migrated = await api.restoreSnapshot(legacySnapshot);
      legacySnapshotMigrationPassed = migrated === true
        && api.exists('/etc/munitos/bios.json')
        && api.read(legacyUserFile) === 'Preserve user data from legacy schema 6.';
    } finally {
      try { if (api.exists(legacyUserFile)) api.remove(legacyUserFile); } catch { }
    }
    push('filesystem:legacy-snapshot-schema6-migration-preserves-user-data', legacySnapshotMigrationPassed,
      'A schema-6 snapshot is upgraded by reseeding missing current system files without overwriting or dropping user-created files.',
      { biosConfigReseeded: api.exists('/etc/munitos/bios.json'), userFileRemovedAfterTest: !api.exists(legacyUserFile) });


    testRoot = `/tmp/__munitos_qa_${process.pid}`;
    const filePath = `${testRoot}.txt`;
    const copyPath = `${testRoot}.copy.txt`;
    const movedPath = `${testRoot}.moved.txt`;
    let initialRead = null;
    let updatedRead = null;
    let copyRead = null;
    let moveExists = false;
    let snapshotPassed = false;
    let searchPassed = false;

    try {
      api.createFile(filePath, 'qa-seed');
      initialRead = api.read(filePath);
      push('filesystem:create-and-read', initialRead === 'qa-seed', 'Created a managed file and read its initial content.', { actual: initialRead });

      api.write(filePath, 'qa-updated');
      updatedRead = api.read(filePath);
      push('filesystem:write', updatedRead === 'qa-updated', 'Write replaced the managed file content.', { actual: updatedRead });

      api.copy(filePath, copyPath);
      copyRead = api.read(copyPath);
      push('filesystem:copy', copyRead === 'qa-updated', 'Copy created an independent file with matching content.', { actual: copyRead });

      const treeSource = `${testRoot}-tree`;
      const treeCopy = `${testRoot}-tree-copy`;
      const nestedSource = `${treeSource}/nested`;
      const emptySource = `${treeSource}/empty.txt`;
      const deepSource = `${nestedSource}/deep.txt`;
      try {
        api.createDirectory(treeSource);
        api.createDirectory(nestedSource);
        api.createFile(emptySource, '');
        api.createFile(deepSource, 'nested copy content');
        api.copy(treeSource, treeCopy);
        const copiedEmpty = api.read(`${treeCopy}/empty.txt`);
        const copiedDeep = api.read(`${treeCopy}/nested/deep.txt`);
        const copiedTreeStat = api.stat(treeCopy);
        const treeCopyPassed = copiedTreeStat?.kind === 'dir' && copiedEmpty === '' && copiedDeep === 'nested copy content';
        push('filesystem:copy-directory-tree-including-empty-files', treeCopyPassed,
          'Copy traverses directories with directory-list operations and preserves nested files plus explicit empty-string content.',
          { copiedTreeKind: copiedTreeStat?.kind || null, copiedEmpty, copiedDeep });
      } finally {
        for (const candidate of [treeCopy, treeSource]) {
          try { if (api.exists(candidate)) api.remove(candidate, { recursive: true }); } catch { }
        }
      }

      api.move(copyPath, movedPath);
      moveExists = api.exists(movedPath) === true && api.exists(copyPath) === false;
      push('filesystem:move', moveExists, 'Move relocated the file and removed its old path.', { movedExists: api.exists(movedPath), oldPathExists: api.exists(copyPath) });

      const searchHits = api.search(path.basename(movedPath), { path: '/tmp', limit: 20 });
      searchPassed = Array.isArray(searchHits) && searchHits.some(item => item.path === movedPath);
      push('filesystem:search', searchPassed, 'Managed filesystem search located the moved QA file.', { hits: searchHits });

      identity = { uid: 0, euid: 0, gid: 0, egid: 0, groups: [0], username: 'root' };
      const snapshot = await api.snapshot();
      api.write(filePath, 'mutated-after-snapshot');
      const restored = await api.restoreSnapshot(snapshot);
      identity = { uid: 1000, euid: 1000, gid: 1000, egid: 1000, groups: [1000], username: 'munitos' };
      const restoredContent = api.read(filePath);
      snapshotPassed = restored === true && restoredContent === 'qa-updated';
      push('filesystem:snapshot-restore', snapshotPassed, 'Snapshot restore reinstated the pre-mutation filesystem state.', { restored, content: restoredContent, snapshotType: typeof snapshot });

      const stat = api.stat(filePath);
      push('filesystem:stat', Boolean(stat && stat.kind === 'file'), 'Stat identifies the QA path as a regular file with POSIX metadata.', { stat });
    } finally {
      for (const candidate of [filePath, copyPath, movedPath]) {
        try { if (api.exists(candidate)) api.remove(candidate); } catch { }
      }
    }

                                                                                                         
    const modeZero = `${testRoot}-mode000`;
    const rootOwned = `/etc/.qa-root-owned-${process.pid}`;
    const stickyFile = `${testRoot}-sticky`;
    try {
      api.createFile(modeZero, 'unlink despite mode 000');
      sandbox[Symbol.for('MUNITOS.fs.internal')].api.chmod(modeZero, '000');
      let modeZeroRead = null;
      try { modeZeroRead = api.read(modeZero); } catch { modeZeroRead = null; }
      const modeZeroReadable = modeZeroRead === 'unlink despite mode 000';
      push('filesystem:mode-zero-file-remains-readable', modeZeroReadable, 'Mode 000 does not restrict regular-file content reads.', { readable: modeZeroReadable });
      api.write(modeZero, 'content remains editable');
      const modeZeroEditable = api.read(modeZero) === 'content remains editable';
      push('filesystem:mode-zero-file-remains-editable', modeZeroEditable, 'Mode 000 does not restrict regular-file content writes.', { editable: modeZeroEditable });
      api.remove(modeZero);
      push('filesystem:posix-unlink-ignores-file-mode', !api.exists(modeZero), 'A user can unlink their own mode-000 file when the parent directory grants write and execute.', { removed: !api.exists(modeZero) });

      identity = { uid: 0, euid: 0, gid: 0, egid: 0, groups: [0], username: 'root' };
      api.createFile(rootOwned, 'root-owned');
      identity = { uid: 1000, euid: 1000, gid: 1000, egid: 1000, groups: [1000], username: 'munitos' };
      let parentAllowed = false;
      try { api.remove(rootOwned); parentAllowed = !api.exists(rootOwned); } catch { parentAllowed = false; }
      push('filesystem:parent-mode-does-not-restrict-unlink', parentAllowed, 'A user can unlink a user-created file regardless of parent mode or owner metadata.', { removed: parentAllowed });

      api.createFile(stickyFile, 'sticky ownership');
      identity = { uid: 1001, euid: 1001, gid: 1001, egid: 1001, groups: [1001], username: 'other' };
      let stickyAllowed = false;
      try { api.remove(stickyFile); stickyAllowed = !api.exists(stickyFile); } catch { stickyAllowed = false; }
      push('filesystem:sticky-bit-does-not-restrict-vfs-delete', stickyAllowed, 'Traditional POSIX sticky-bit ownership rules do not restrict VFS deletion of user-created files.', { removed: stickyAllowed });
      identity = { uid: 1000, euid: 1000, gid: 1000, egid: 1000, groups: [1000], username: 'munitos' };

      const storagePath = '/home/munitos/.local/share/munitos/browser/Storage/LocalStorage.db';
      sandbox.localStorage.setItem('munitos-qa-storage-key', 'must-be-removed');
      api.write(storagePath, JSON.stringify({ schema: 1, provider: 'browser.localStorage', entries: {}, replace: true }));
      const localStorageCleared = sandbox.localStorage.getItem('munitos-qa-storage-key') === null;
      push('filesystem:dynamic-local-storage-file-write-updates-backend', localStorageCleared, 'Writing a dynamic LocalStorage provider file updates the actual backing Storage object.', { keyRemoved: localStorageCleared });
      sandbox.sessionStorage.setItem('munitos-qa-session-key', 'must-be-removed');
      api.write('/home/munitos/.local/share/munitos/browser/Storage/SessionStorage.db', JSON.stringify({ schema: 1, provider: 'browser.sessionStorage', entries: {}, replace: true }));
      const sessionStorageCleared = sandbox.sessionStorage.getItem('munitos-qa-session-key') === null;
      push('filesystem:dynamic-session-storage-file-write-updates-backend', sessionStorageCleared, 'Writing a dynamic SessionStorage provider file updates the actual backing Storage object.', { keyRemoved: sessionStorageCleared });

      identity = { uid: 0, euid: 0, gid: 0, egid: 0, groups: [0, 10, 42], username: 'root' };
      const credentialPath = '/etc/shadow';
      const originalShadow = api.read(credentialPath);
      let immutableContentEditable = false;
      try {
        api.write(credentialPath, originalShadow + '# VFS content-edit regression\n');
        immutableContentEditable = api.read(credentialPath) === originalShadow + '# VFS content-edit regression\n';
        api.write(credentialPath, originalShadow);
      } catch { immutableContentEditable = false; }
      push('filesystem:protected-credential-files-remain-writable', immutableContentEditable, 'Protected seed files remain readable and writable through VFS; protection applies to deletion, not ordinary data access.', { editable: immutableContentEditable });
      identity = { uid: 1000, euid: 1000, gid: 1000, egid: 1000, groups: [1000, 100, 27], username: 'munitos' };
    } finally {
      identity = { uid: 0, euid: 0, gid: 0, egid: 0, groups: [0], username: 'root' };
      for (const candidate of [modeZero, rootOwned, stickyFile]) { try { if (api.exists(candidate)) api.remove(candidate); } catch { } }
      identity = { uid: 1000, euid: 1000, gid: 1000, egid: 1000, groups: [1000], username: 'munitos' };
    }

    const leftovers = [filePath, copyPath, movedPath].filter(candidate => api.exists(candidate));
    push('filesystem:cleanup', leftovers.length === 0, leftovers.length ? 'Temporary filesystem fixtures remain after cleanup.' : 'Temporary filesystem fixtures were fully removed.', { leftovers });

    const internalFilesystem = sandbox[Symbol.for('MUNITOS.fs.internal')]?.api;
    const seedNodeCount = api.stats().nodes;
    const countTreeNodes = node => 1 + (node.type === 'directory' ? (node.children || []).reduce((sum, child) => sum + countTreeNodes(child), 0) : 0);
    const expectedManifestNodeCount = countTreeNodes(JSON.parse(manifest).root);
    const resetProbeDirectory = '/tmp/qa-reset-node-estimate';
    let resetNodeEstimate = false;
    try {
      api.createDirectory(resetProbeDirectory);
      for (let index = 0; index < 32; index++) api.createFile(`${resetProbeDirectory}/entry-${index}.txt`, `reset probe ${index}`);
      const expandedNodeCount = api.stats().nodes;
      internalFilesystem?.lifecycle?.reset?.();
      await internalFilesystem?.ready?.();
      const postResetNodeCount = api.stats().nodes;
      resetNodeEstimate = expandedNodeCount >= seedNodeCount + 33
        && postResetNodeCount === expectedManifestNodeCount
        && !api.exists(resetProbeDirectory)
        && api.exists('/mnt/c/Windows/System32');
      push('filesystem:reset-recounts-node-estimate-before-vfs-reseed', resetNodeEstimate,
        'A filesystem reset clears stale node accounting before reseeding the expanded VFS manifest.',
        { seedNodeCount, expectedManifestNodeCount, expandedNodeCount, postResetNodeCount, probeRemoved: !api.exists(resetProbeDirectory) });
    } catch (error) {
      push('filesystem:reset-recounts-node-estimate-before-vfs-reseed', false,
        'The filesystem reset did not reinitialize the expanded VFS tree cleanly.', { error: normalizeError(error), seedNodeCount });
    }
  } catch (error) {
    outcomes.push(result('filesystem:engine-unexpected-error', 'FAIL', 'The isolated real filesystem engine threw unexpectedly.', { error: normalizeError(error) }));
  } finally {
    try { api?.dispose?.(); } catch (error) {
      outcomes.push(result('filesystem:dispose', 'FAIL', 'Filesystem engine dispose failed during cleanup.', { error: normalizeError(error) }));
    }
  }
  return outcomes;
}
