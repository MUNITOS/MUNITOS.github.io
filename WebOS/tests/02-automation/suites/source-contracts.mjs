import fs from 'node:fs/promises';
import path from 'node:path';
import { inspectFrozenPaths } from '../../_shared/frozen-integrity.mjs';
import { result } from '../../_shared/assertions.mjs';

const VFS_DEFAULTS = Object.freeze({
  'system.hostname': 'MUNITOS',
  'system.username': 'munitos',
  'system.home': '/home/munitos',
  'system.locale': 'en_US.UTF-8',
  'system.version': '2.9.1',
  'system.uid': '1000',
  'system.primaryUsername': 'munitos'
});
const resolveVfsValue = value => {
  if (typeof value === 'string') return value;
  if (!value || typeof value !== 'object') return value ?? '';
  if (typeof value.$ref === 'string') return VFS_DEFAULTS[value.$ref] ?? '';
  if (typeof value.$template === 'string') return value.$template.replace(/\{\{([a-z0-9._-]+)\}\}/gi, (_match, key) => VFS_DEFAULTS[key] ?? '');
  return value;
};
const flattenVfsTree = manifest => {
  const rows = [];
  const walk = (node, parentPath) => {
    for (const child of node?.children || []) {
      const name = String(resolveVfsValue(child.name));
      const itemPath = parentPath === '/' ? `/${name}` : `${parentPath}/${name}`;
      const row = { ...child, name, path: itemPath, content: resolveVfsValue(child.content) };
      rows.push(row);
      if (child.type === 'directory') walk(child, itemPath);
    }
  };
  walk(manifest.root, '/');
  return rows;
};

export async function runSourceContracts(root) {
  const outcomes = [];
  try {
    const manifest = JSON.parse(await fs.readFile(path.join(root, 'assets/js/system/vfs.json'), 'utf8'));
    const treeEntries = flattenVfsTree(manifest);
    const virtualTextFiles = treeEntries.filter(entry => /\.(?:md|txt)$/i.test(String(entry.path || '')));
    const variables = manifest.variables && typeof manifest.variables === 'object' && !Array.isArray(manifest.variables) ? manifest.variables : {};
    const treeErrors = [];
    const expressionCounts = { name: 0, content: 0, target: 0 };
    const visitTree = (node, parentPath = '/') => {
      if (!node || !['directory', 'file', 'symlink', 'dynamic'].includes(node.type)) { treeErrors.push(`INVALID_NODE_TYPE:${parentPath}`); return; }
      const nameValue = node.name;
      const name = String(resolveVfsValue(nameValue));
      if (node !== manifest.root && (!name || name.includes('/') || name === '.' || name === '..')) treeErrors.push(`INVALID_NODE_NAME:${parentPath}:${name}`);
      if (nameValue && typeof nameValue === 'object') {
        if (typeof nameValue.$ref === 'string') expressionCounts.name++;
        else if (typeof nameValue.$template === 'string') expressionCounts.name++;
        else treeErrors.push(`INVALID_NAME_EXPRESSION:${parentPath}`);
      }
      for (const key of ['content', 'target']) {
        const value = node[key];
        if (value && typeof value === 'object' && !Array.isArray(value)) {
          if (typeof value.$ref === 'string') { if (key !== 'content' && key !== 'target') treeErrors.push(`INVALID_EXPRESSION_FIELD:${key}`); expressionCounts[key]++; }
          else if (typeof value.$template === 'string') expressionCounts[key]++;
          else treeErrors.push(`INVALID_${key.toUpperCase()}_EXPRESSION:${parentPath}`);
        }
      }
      const itemPath = parentPath === '/' ? `/${name}` : `${parentPath}/${name}`;
      if (node.type === 'directory') {
        if (!Array.isArray(node.children)) treeErrors.push(`DIRECTORY_WITHOUT_CHILDREN:${itemPath}`);
        else {
          const seen = new Set();
          for (const child of node.children) {
            const childName = String(resolveVfsValue(child?.name));
            if (seen.has(childName)) treeErrors.push(`DUPLICATE_SIBLING:${itemPath}/${childName}`);
            seen.add(childName);
            visitTree(child, itemPath);
          }
        }
      } else if (Array.isArray(node.children)) treeErrors.push(`NON_DIRECTORY_WITH_CHILDREN:${itemPath}`);
    };
    if (manifest.schema !== 7 || manifest.format !== 'MUNITOS.FS.Tree' || manifest.root?.type !== 'directory' || manifest.root?.name !== '/' || Array.isArray(manifest.entries)) treeErrors.push('TREE_SCHEMA_OR_ROOT_INVALID');
    visitTree(manifest.root, '');
    const expressionRefs = [];
    const scanExpressions = (value, key = '') => {
      if (!value || typeof value !== 'object') return;
      if (typeof value.$ref === 'string') {
        if (!Object.hasOwn(variables, value.$ref)) expressionRefs.push({ field: key, ref: value.$ref });
        if (!['name', 'content', 'target'].includes(key)) treeErrors.push(`DYNAMIC_VALUE_IN_FIXED_STRUCTURE:${key}`);
        return;
      }
      if (typeof value.$template === 'string') {
        for (const match of value.$template.matchAll(/\{\{([a-z0-9._-]+)\}\}/gi)) if (!Object.hasOwn(variables, match[1])) expressionRefs.push({ field: key, ref: match[1] });
        if (!['name', 'content', 'target'].includes(key)) treeErrors.push(`DYNAMIC_TEMPLATE_IN_FIXED_STRUCTURE:${key}`);
        return;
      }
      for (const [childKey, childValue] of Object.entries(value)) scanExpressions(childValue, childKey);
    };
    scanExpressions(manifest.root);
    const vfsTreeContract = treeErrors.length === 0 && expressionRefs.length === 0 && treeEntries.length > 100 && expressionCounts.name > 0 && expressionCounts.content > 0 && expressionCounts.target > 0;
    outcomes.push(result('source:vfs-tree-fixed-structure-live-values', vfsTreeContract ? 'PASS' : 'FAIL',
      'VFS is a stable nested directory tree; live variables are only allowed in node name, file content or symlink target values, and every reference is declared.',
      { schema: manifest.schema, format: manifest.format, entries: treeEntries.length, variables: Object.keys(variables), expressionCounts, treeErrors, expressionRefs }));
    const vfsText = JSON.stringify(manifest).toLowerCase();
    const activeFakeDataAbsent = !vfsText.includes('.invalid') && !vfsText.includes('cloud synchronization placeholder')
      && !treeEntries.some(entry => entry.path === '/mnt/c/Users/munitos/OneDrive')
      && !treeEntries.some(entry => entry.path === '/etc/systemd/system/munitos-desktop.service');
    const systemdExamplePresent = treeEntries.some(entry => entry.path === '/usr/share/munitos/examples/systemd/munitos-desktop.service.example');
    outcomes.push(result('source:vfs-no-fake-active-services-or-hostnames', activeFakeDataAbsent && systemdExamplePresent ? 'PASS' : 'FAIL',
      'The active VFS contains no invalid example hostnames, unused cloud-sync placeholder or non-running systemd service; explanatory service material is kept under examples.',
      { activeFakeDataAbsent, systemdExamplePresent }));
    const coreSource = await fs.readFile(path.join(root, 'assets/js/system/core.js'), 'utf8');
    const commandSource = await fs.readFile(path.join(root, 'assets/js/system/commands.js'), 'utf8');
    const legacyHash = 'sha256$7b89c2c6c09a014b922999d571d3698283b3024a4be45cc50cdc25283766e7ea';
    const identity = treeEntries.find(entry => entry.path === '/etc/shadow');
    const obsoleteRootReadMeRemoved = !treeEntries.some(entry => entry.path === '/root/ReadMe.txt');
    const uiSource = await fs.readFile(path.join(root, 'assets/js/system/ui.js'), 'utf8');
    const passwordAuthenticationPass = obsoleteRootReadMeRemoved
      && String(identity?.content || '').includes(legacyHash)
      && coreSource.includes("const PASSWORD_HASH_SCHEME = 'pbkdf2-sha256'")
      && coreSource.includes('const setAccountPassword = async')
      && coreSource.includes('const validateNewPassword =')
      && !coreSource.includes('FIXED_PASSWORD')
      && /R\('passwd', 'passwd \[USER\]'/.test(commandSource)
      && /batch password input is disabled/.test(commandSource)
      && uiSource.includes("termInput.type = passwordMode ? 'password' : 'text'")
      && uiSource.includes("runtime.setDraft(isPasswordInput() ? '' : termInput.value)");
    outcomes.push(result('source:password-authentication-contract', passwordAuthenticationPass ? 'PASS' : 'FAIL',
      'Core supports per-account PBKDF2 password verifiers and controlled password changes; command and terminal UI contracts mask and exclude secret input from history/drafts.',
      { virtualTextFiles, obsoleteRootReadMeRemoved, legacySeedHashPresent: String(identity?.content || '').includes(legacyHash), passwordAuthenticationPass }));
  } catch (error) {
    outcomes.push(result('source:fixed-password-policy', 'FAIL', 'Could not validate fixed-password policy files.', { error: String(error?.stack || error) }));
  }


                                                                                             
  try {
    const integrity = await inspectFrozenPaths(root);
    outcomes.push(result('project:frozen-path-integrity', integrity.pass ? 'PASS' : 'FAIL',
      integrity.pass
        ? `${integrity.actualFiles} protected CSS, system, pkg and image files match their SHA-256 snapshot; the documents directory contains only the requested help -f output artifact.`
        : 'Frozen-path integrity failed: inspect invalid rows, duplicates, unsafe paths, symlinks, missing, added or changed files.',
      integrity));
  } catch (error) {
    outcomes.push(result('project:frozen-path-integrity', 'FAIL', 'Could not verify the frozen-path contract.', { error: String(error?.stack || error) }));
  }

  const indexSource = await fs.readFile(path.join(root, 'index.html'), 'utf8');
  const startButtonTag = indexSource.match(/<button\b[^>]*\bid=["']start-button["'][^>]*>/i)?.[0] || '';
  const startMenuTag = indexSource.match(/<section\b[^>]*\bid=["']start-menu["'][^>]*>/i)?.[0] || '';
  const startMenuAccessibility = /aria-controls=["']start-menu["']/i.test(startButtonTag)
    && /aria-expanded=["']false["']/i.test(startButtonTag)
    && /aria-label=["']Start menu["']/i.test(startMenuTag)
    && /\bhidden(?:\s|>)/i.test(startMenuTag);
  outcomes.push(result('desktop:start-menu-accessibility-contract', startMenuAccessibility ? 'PASS' : 'FAIL',
    startMenuAccessibility ? 'The Start button is associated with its initially hidden menu and exposes the correct initial expanded state.' : 'The Start button and Start Menu accessibility relationship is incomplete.',
    { startButtonPresent: Boolean(startButtonTag), startMenuPresent: Boolean(startMenuTag), startMenuAccessibility }));

  const config = JSON.parse(await fs.readFile(path.join(root, 'tests/config/project.json'), 'utf8'));
  const htmlEntrypoints = ['index.html', 'terminal.html'];
  for (const entry of htmlEntrypoints) {
    const source = await fs.readFile(path.join(root, entry), 'utf8');
    const scripts = [...source.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)].map(match => match[1].split(/[?#]/, 1)[0]);
    const required = config.criticalScriptOrder;
    let cursor = -1;
    let ordered = true;
    for (const script of required) {
      const position = scripts.indexOf(script);
      if (position <= cursor) ordered = false;
      cursor = position;
    }
    outcomes.push(result(`${entry}:critical-script-order`, ordered ? 'PASS' : 'FAIL', ordered ? 'Critical runtime scripts are ordered correctly.' : 'Critical runtime script order violates the declared contract.', { scripts }));
    const desktopTail = entry === 'index.html'
      ? ['assets/js/script.js']
      : [];
    let desktopCursor = -1;
    const desktopOrdered = desktopTail.every(script => {
      const position = scripts.indexOf(script);
      const valid = position > desktopCursor;
      desktopCursor = position;
      return valid;
    });
    const desktopScriptsDeferred = desktopTail.every(script => {
      const tag = [...source.matchAll(/<script\b[^>]*>/gi)].map(match => match[0]).find(tag => tag.includes(script));
      return Boolean(tag && /\bdefer(?:\s|=|>)/i.test(tag));
    });
    outcomes.push(result(`${entry}:desktop-script-order`, desktopOrdered && desktopScriptsDeferred ? 'PASS' : 'FAIL', desktopOrdered && desktopScriptsDeferred ? 'Desktop subscribes before eager app registration; DOMContentLoaded gates the actual start until every deferred module has run.' : 'Desktop script order or defer semantics can race eager application registration.', { desktopTail, desktopOrdered, desktopScriptsDeferred }));
  }

  const filesystemSource = await fs.readFile(path.join(root, 'assets/js/system/fs.js'), 'utf8');
  const statsSourceStart = filesystemSource.indexOf('const systemStats = () =>');
  const statsSourceEnd = filesystemSource.indexOf('const createArchive =', statsSourceStart);
  const statsImplementation = statsSourceStart >= 0 && statsSourceEnd > statsSourceStart
    ? filesystemSource.slice(statsSourceStart, statsSourceEnd) : '';
  const fsStatsCleanup = statsImplementation.includes('calculateTreeStats()')
    && !statsImplementation.includes('optimizer')
    && filesystemSource.includes('let treeStatsCache = null')
    && /const emitChange = \(type, inputPath, options = \{\}\) => \{\s*treeStatsCache = null/.test(filesystemSource);
  outcomes.push(result('filesystem:stats-contract-clean-and-cached', fsStatsCleanup ? 'PASS' : 'FAIL',
    'Filesystem stats use the cached tree totals and do not expose the unused null optimizer field.',
    { statsImplementation, treeCachePresent: filesystemSource.includes('let treeStatsCache = null'), mutationInvalidatesCache: fsStatsCleanup }));

  const fsManifest = JSON.parse(await fs.readFile(path.join(root, 'assets/js/system/vfs.json'), 'utf8'));
  const schemaVersion = Number(fsManifest.schema ?? fsManifest.schemaVersion ?? 0);
  const fileSystemCheck = Number.isFinite(schemaVersion) && schemaVersion > 0 && Object.keys(fsManifest).length > 0;
  outcomes.push(result('filesystem:manifest-shape', fileSystemCheck ? 'PASS' : 'FAIL', fileSystemCheck ? `Filesystem manifest parsed (schema marker ${schemaVersion || 'present'}).` : 'Filesystem manifest has no valid root structure.', { schemaVersion, rootKeys: Object.keys(fsManifest).slice(0, 20) }));

  const fsEntries = flattenVfsTree(fsManifest);
  const accountFiles = new Map(fsEntries.filter(entry => ['/etc/passwd','/etc/group','/etc/shadow','/etc/gshadow'].includes(entry.path)).map(entry => [entry.path, entry]));
  const passwdContent = accountFiles.get('/etc/passwd')?.content || '';
  const groupContent = accountFiles.get('/etc/group')?.content || '';
  const shadowContent = accountFiles.get('/etc/shadow')?.content || '';
  const posixAccountFiles = ['/etc/passwd','/etc/group','/etc/shadow','/etc/gshadow'].every(item => accountFiles.has(item))
    && /^root:x:0:0:[^:\r\n]*:\/root:\/bin\/sh$/m.test(passwdContent)
    && /^munitos:x:1000:1000:[^:\r\n]*:\/home\/munitos:\/bin\/sh$/m.test(passwdContent)
    && /^wheel:x:10:root$/m.test(groupContent) && /^sudo:x:27:munitos$/m.test(groupContent)
    && /^root:sha256\$[a-f0-9]{64}:/im.test(shadowContent) && /^munitos:sha256\$[a-f0-9]{64}:/im.test(shadowContent)
    && accountFiles.get('/etc/shadow')?.permissions === 0o600 && accountFiles.get('/etc/shadow')?.attributes?.includes('i');
  const proprietarySystemTreesAbsent = !fsEntries.some(entry => ['/etc/munitos/legacy','/boot/munitos/legacy','/run/munitos/legacy','/proc/munitos/legacy','/tmp/munitos/legacy'].some(prefix => entry.path === prefix || entry.path.startsWith(`${prefix}/`)));
  outcomes.push(result('filesystem:posix-account-files-and-fhs-system-paths', posixAccountFiles && proprietarySystemTreesAbsent ? 'PASS' : 'FAIL', 'VFS uses passwd/group/shadow account files and standard system locations rather than proprietary JSON identity trees.', { posixAccountFiles, proprietarySystemTreesAbsent, accountFilePaths: [...accountFiles.keys()] }));

  const desktopStartupGate = await fs.readFile(path.join(root, 'assets/js/script.js'), 'utf8');
  const bootLoaderEntry = fsEntries.find(entry => entry.path === '/boot/loader/entries/munitos.conf');
  const bootEntryContent = bootLoaderEntry?.content || '';
  const indexEntrypoint = await fs.readFile(path.join(root, 'index.html'), 'utf8');
  const entryScripts = [...indexEntrypoint.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)].map(match => match[1].split(/[?#]/, 1)[0]);
  const bootDesktopIndex = entryScripts.indexOf('assets/js/script.js');
  const startupGatePassed = desktopStartupGate.includes("document.addEventListener('DOMContentLoaded'")
    && desktopStartupGate.includes("document.readyState === 'complete'")
    && /title MUNITOS browser environment/.test(bootEntryContent)
    && bootDesktopIndex >= 0 && desktopStartupGate.includes('APP_REGISTRY_PATH') && desktopStartupGate.includes('manifestURL') && desktopStartupGate.includes('readDesktopShortcutIds')
    && !desktopStartupGate.includes('MUNITOSWorkerAPI') && !desktopStartupGate.includes('new Worker');
  outcomes.push(result('desktop:waits-for-deferred-script-graph', startupGatePassed ? 'PASS' : 'FAIL',
    startupGatePassed ? 'Desktop initialization waits until all deferred entrypoint scripts have executed; the embedded boot manifest uses the same listener-before-module order.' : 'Desktop can initialize before deferred application modules finish registering.'));

  const activeSourceFiles = await Promise.all(['assets/js/system/core.js','assets/js/system/commands.js','assets/js/system/vfs.json','index.html','terminal.html'].map(relative => fs.readFile(path.join(root, relative), 'utf8')));
  const promotionalTextAbsent = !activeSourceFiles.some(value => /\bt\.me\/|(?:sponsor|news).{0,80}https?:\/\//i.test(value));
  outcomes.push(result('branding:promotional-banner-removed', promotionalTextAbsent ? 'PASS' : 'FAIL', 'The requested promotional footer/banner is absent from active runtime and manifest content.'));

  const vfs = JSON.parse(await fs.readFile(path.join(root, 'assets/js/system/vfs.json'), 'utf8'));
  const vfsEntries = flattenVfsTree(vfs);
  const vfsPaths = vfsEntries.map(entry => entry.path);
  const expectedRootEntries = ['/bin','/boot','/dev','/etc','/home','/lib','/lib64','/media','/mnt','/opt','/proc','/root','/run','/sbin','/srv','/sys','/tmp','/usr','/var'];
  const actualRootEntries = vfsPaths.filter(value => value.split('/').filter(Boolean).length === 1).sort();
  const canonicalHierarchy = expectedRootEntries.every(value => vfsPaths.includes(value)) && JSON.stringify(actualRootEntries) === JSON.stringify([...expectedRootEntries].sort());
  const noLegacyRoots = !vfsPaths.some(value => /^\/(?:Windows|Users|System|Program Files|Temp|Settings)(?:\/|$)/.test(value));
  const noPolicyModel = vfsEntries.every(entry => !('accessPolicy' in entry) && ['system','builtin-app','package','user','runtime'].includes(entry.origin) && typeof entry.protected === 'boolean' && !(['free','editable','system'].includes(entry.mode)));
  const nestedTreeContract = vfs.format === 'MUNITOS.FS.Tree' && Number(vfs.schema) === 7 && vfs.root?.type === 'directory' && Array.isArray(vfs.root.children) && !Array.isArray(vfs.entries) && Object.keys(vfs.variables || {}).length > 0;
  outcomes.push(result('filesystem:linux-hierarchy-and-posix-manifest', canonicalHierarchy && noLegacyRoots && noPolicyModel && nestedTreeContract ? 'PASS' : 'FAIL', 'VFS uses a canonical Linux-like hierarchy, nested directory tree, dynamic variable references and deletion-only protection metadata.', { canonicalHierarchy, rootEntries: actualRootEntries, noLegacyRoots, noPolicyModel, nestedTreeContract, entries: vfsEntries.length }));

  const antivirusApi = await fs.readFile(path.join(root, 'assets/js/system/Antivirus.js'), 'utf8');
  const antivirusOnlyPackageApi = /const scanPackage = async \(artifact, options = \{\}\)/.test(antivirusApi) && /Object\.freeze\(\{\s*scanPackage\s*\}\)/.test(antivirusApi) && !/scanCode|scanSource/.test(antivirusApi);
  outcomes.push(result('antivirus:scan-package-only', antivirusOnlyPackageApi ? 'PASS' : 'FAIL', 'The Antivirus public module only exposes package artifact scanning.'));

  const bios = await fs.readFile(path.join(root, 'assets/js/system/bios/bios.js'), 'utf8');
  const biosChecks = {
    recoveryRoot: bios.includes('munitos-recovery-runtime'),
    firstRunRoute: bios.includes('run-light-munitos'),
    launchEvent: bios.includes('munitos-recovery-launch'),
    bootCatalogs: bios.includes('loadBiosCatalogs')
  };
  outcomes.push(result('bios:recovery-contract', Object.values(biosChecks).every(Boolean) ? 'PASS' : 'FAIL', 'Recovery boot-flow anchors are present in the BIOS implementation.', biosChecks));

  const core = await fs.readFile(path.join(root, 'assets/js/system/core.js'), 'utf8');
  const coreChecks = {
    commandRegistry: core.includes('const commandList = () => Array.from(state.commands.values())'),
    publicCommandList: /list:\s*\(\)\s*=>\s*Object\.freeze\(commandList\(\)/.test(core),
    lifecycleStatus: core.includes('const getCoreLifecycleStatus'),
    lifecycleReady: core.includes("coreLifecycleState = 'ready'")
  };
  outcomes.push(result('core:public-contracts', Object.values(coreChecks).every(Boolean) ? 'PASS' : 'FAIL', 'Core command registry and lifecycle contracts are present.', coreChecks));

  const factoryResetContract = /const resetMunitosEnvironment = async \(options = \{\}\) => \{[\s\S]*?if \(typeof packageApi\.reset === 'function'\) await packageApi\.reset\(\);[\s\S]*?clearBrowserOriginStorage\(\)/.test(core)
  outcomes.push(result('core:factory-reset-awaits-package-teardown', factoryResetContract ? 'PASS' : 'FAIL', factoryResetContract ? 'Core environment reset awaits package teardown and can clear origin-scoped browser storage.' : 'Core environment reset does not await package teardown or expose the origin-erasure path.'));
  const eraseOperationContract = core.includes("if (state.originStorageErased === true) return false;")
    && core.includes("preserveOperationId: options?.operationId")
    && core.includes("operation.id !== (preserveActiveOperation ? preserveOperationId : '')");
  outcomes.push(result('core:root-erase-preserves-invoking-operation', eraseOperationContract ? 'PASS' : 'FAIL',
    'The root erase operation is not cancelled by its own reset and persistence remains disabled after the destructive clear.'));

  const desktopScript = await fs.readFile(path.join(root, 'assets/js/script.js'), 'utf8');
  const sharedAppFiles = await Promise.all(['assets/js/apps/app-kit.js', 'assets/js/apps/applications.css'].map(async relative =>
    await fs.stat(path.join(root, relative)).then(() => true).catch(() => false)));
  const desktopEncapsulation = !desktopScript.includes('MUNITOSDesktopAPI')
    && !desktopScript.includes('MUNITOSAppModules')
    && sharedAppFiles.every(exists => !exists);
  outcomes.push(result('desktop:private-implementation-no-export', desktopEncapsulation ? 'PASS' : 'FAIL',
    desktopEncapsulation ? 'Desktop registry, window and shell operations stay private; shared App Kit assets are removed.' : 'Desktop exports an API or shared App Kit assets remain.',
    { hasDesktopAPI: desktopScript.includes('MUNITOSDesktopAPI'), hasSharedModuleRegistry: desktopScript.includes('MUNITOSAppModules'), sharedAppFilesPresent: sharedAppFiles }));

  const antivirus = await fs.readFile(path.join(root, 'assets/js/system/Antivirus.js'), 'utf8');
  const antivirusExportsOnlyPackageScan = /Object\.freeze\(\{\s*scanPackage\s*\}\)/.test(antivirus)
    && !/\bscanCode\s*:/.test(antivirus)
    && !/\bscanSource\s*:/.test(await fs.readFile(path.join(root, 'assets/js/system/kernel.js'), 'utf8'));
  outcomes.push(result('antivirus:package-only-public-api', antivirusExportsOnlyPackageScan ? 'PASS' : 'FAIL',
    antivirusExportsOnlyPackageScan ? 'Antivirus exposes only scanPackage; direct source scanning is not part of the public API.' : 'A direct source-scanning API remains publicly exposed.',
    { exportsScanPackageOnly: /Object\.freeze\(\{\s*scanPackage\s*\}\)/.test(antivirus) }));

  const fileExplorer = await fs.readFile(path.join(root, 'assets/js/apps/fileexplorer/fileexplorer.js'), 'utf8');
  const accessActionsDeclaration = filesystemSource.match(/ACCESS_ACTIONS\s*=\s*Object\.freeze\(\[([^\]]+)\]\)/)?.[1] || '';
  const contentAccessFlagsRemoved = !/['"](?:read|write)['"]/.test(accessActionsDeclaration)
    && !/\bReadable\b|\bWritable\b/.test(fileExplorer);
  const posixFileExplorer = !/\bpolicy\b/.test(fileExplorer)
    && fileExplorer.includes('record?.permissions?.[operation]')
    && contentAccessFlagsRemoved
    && fileExplorer.includes("can(record, 'copy')")
    && fileExplorer.includes("can(record, 'move')")
    && fileExplorer.includes("can(record, 'rename')")
    && fileExplorer.includes("can(record, 'delete')")
    && fileExplorer.includes('record.uid')
    && fileExplorer.includes('record.gid')
    && fileExplorer.includes('record.mode');
  const securityConfig = vfsEntries.filter(entry => entry.type === 'file' && typeof entry.content === 'string' && /\.json$/i.test(entry.path));
  const legacySecurityPolicy = securityConfig.some(entry => {
    try {
      const data = JSON.parse(entry.content);
      return ['credentialFileMode','usersManifestMode','groupsManifestMode','allowedFileSystemModes','normalWritesRequireMode','systemManagedFiles','filePolicyMutation'].some(key => Object.hasOwn(data, key));
    } catch { return false; }
  });
  outcomes.push(result('filesystem:file-manager-posix-access', posixFileExplorer && !legacySecurityPolicy ? 'PASS' : 'FAIL',
    'File Explorer reports POSIX owner/mode metadata and gates file operations using the VFS permission snapshot without legacy security policy labels.',
    { posixFileExplorer, legacySecurityPolicy, contentAccessFlagsRemoved, accessActionsDeclaration }));
  const windowsNamePolicy = fileExplorer.includes("normalize('NFC')")
    && fileExplorer.includes('name.length > 255')
    && fileExplorer.includes("parent === '/mnt/c' || parent.startsWith('/mnt/c/')")
    && fileExplorer.includes('The name contains characters that Windows does not allow.')
    && fileExplorer.includes('CONIN\\$')
    && fileExplorer.includes('COM[1-9¹²³]')
    && fileExplorer.includes('LPT[1-9¹²³]')
    && fileExplorer.includes('POSIX filename');
  outcomes.push(result('filesystem:file-explorer-windows-name-validation', windowsNamePolicy ? 'PASS' : 'FAIL',
    'File Explorer validates Unicode-normalized Windows names, rejects forbidden characters and reserved device names, and enforces 255 characters / 20 words.',
    { windowsNamePolicy }));

  const kernel = await fs.readFile(path.join(root, 'assets/js/system/kernel.js'), 'utf8');
  const packageCommands = await fs.readFile(path.join(root, 'assets/js/system/commands.js'), 'utf8');
  const packageFiles = await fs.readdir(path.join(root, 'assets/js/pkg'));
  const vfsManifest = JSON.parse(await fs.readFile(path.join(root, 'assets/js/system/vfs.json'), 'utf8'));
  const managedModules = flattenVfsTree(vfsManifest).find(entry => entry.path === '/usr/lib/munitos/services/RuntimeModules.json');
  const managedModuleList = JSON.parse(managedModules?.content || '{"modules":[]}').modules || [];
  const isolationFileExists = await fs.stat(path.join(root, 'assets/js/system/Isolation.js')).then(() => true).catch(() => false);
  const packageChecks = {
    directRuntime: kernel.includes('createDirectPackageApi') && kernel.includes("execution: 'direct'") && kernel.includes('installPackageModule'),
    noIsolationRuntime: !isolationFileExists && !kernel.includes('MUNITOSIsolationAPI') && !kernel.includes('isolationApi.launch') && !managedModuleList.some(item => item.id === 'isolated-package-runtime' || item.owner === 'assets/js/system/Isolation.js'),
    noManifestPermissions: !/sourceManifest\.permissions|normalizePackagePermissions|PACKAGE_PERMISSION_GROUPS/.test(kernel),
    questionApiAlwaysPresent: kernel.includes('question: (title, detail ='),
    antivirusAndApprovalRemain: kernel.includes('scanPackage') && kernel.includes('skipConfirmation') && kernel.includes('requestQuestion'),
    supportedPackageRemoval: /const removePackage = async/.test(kernel) && /removePackage,/.test(kernel) && /remove: \(\.\.\.args\) => \{ requireKernelAuthorization\('package\.manage'\)/.test(kernel) && !/togglePackage/.test(packageCommands),
    namespaceSubcommands: kernel.includes('subcommands') && kernel.includes("'*'")
  };
  outcomes.push(result('packages:direct-runtime-and-manifest-contract', Object.values(packageChecks).every(Boolean) ? 'PASS' : 'FAIL', 'Packages use the direct runtime, manifests have no permissions field, installation keeps antivirus and confirmation, and package removal is available through the authorized package API.', packageChecks));
  const lifecycleCleanup = {
    oldModuleKeptUntilCommit: kernel.includes('previousModule = state.pkgModules.get(packageKey) || null;') && kernel.includes('if (wasInstalled && previousModule)') && kernel.includes('if (previousModule && previousModule !== state.pkgModules.get(packageKey))'),
    updateHashOnlyAfterInstall: kernel.includes("status: 'updated'") && kernel.includes('update-available'),
    noIsolationArtifacts: !kernel.includes('MUNITOSIsolationAPI') && !kernel.includes('isolationRuntime')
  };
  outcomes.push(result('packages:atomic-update-lifecycle-contract', Object.values(lifecycleCleanup).every(Boolean) ? 'PASS' : 'FAIL',
    'A package update keeps the prior module active until the new module succeeds and commits the new hash only after success.', lifecycleCleanup));

  const [testPackage, testLock, indexHtml, terminalHtml, coreVersionSource, kernelVersionSource, uiVersionSource, commandVersionSource, workerVersionSource, fsVersionSource, antivirusVersionSource, rootCss, styleCss, supportCss, terminalXCss] = await Promise.all([
    'tests/package.json', 'tests/package-lock.json',
    'index.html', 'terminal.html', 'assets/js/system/core.js', 'assets/js/system/kernel.js', 'assets/js/system/ui.js',
    'assets/js/system/commands.js', 'assets/js/system/worker.js', 'assets/js/system/fs.js', 'assets/js/system/Antivirus.js',
    'assets/css/root.css', 'assets/css/style.css', 'assets/css/x.css', 'assets/css/terminalX.css'
  ].map(relative => fs.readFile(path.join(root, relative), 'utf8')));
  const packageVersion = JSON.parse(testPackage).version;
  const lockVersion = JSON.parse(testLock).packages?.['']?.version;
  const sourceVersionsAligned = [coreVersionSource, kernelVersionSource, uiVersionSource, commandVersionSource, fsVersionSource, antivirusVersionSource]
    .every(source => source.includes("FILE_VERSION = '2.9.1'") || source.includes("VERSION = '2.9.1'"))
    && workerVersionSource.includes("WORKER_VERSION = '2.9.1'")
    && indexHtml.includes('name="munitos-version" content="2.9.1"')
    && terminalHtml.includes('name="munitos-version" content="2.9.1"');
  const releaseDocsConsistent = config.version === '2.9.1'
    && sourceVersionsAligned
    && indexHtml.includes('assets/js/script.js') && indexHtml.includes('data-apps-root="./apps/"')
    && !indexHtml.includes('assets/js/system/theme.js') && !terminalHtml.includes('assets/js/system/theme.js')
    && !indexHtml.includes('assets/js/system/Isolation.js') && !terminalHtml.includes('assets/js/system/Isolation.js')
    && uiVersionSource.includes('const initializeTheme =')
    && packageVersion === '2.9.1' && lockVersion === '2.9.1';
  outcomes.push(result('release:source-and-entrypoint-contracts', releaseDocsConsistent ? 'PASS' : 'FAIL',
    'Release version, system module paths, entrypoints and test package versions remain aligned after the documentation cleanup.',
    { projectVersion: config.version, packageVersion, lockVersion, sourceVersionsAligned, releaseDocsConsistent }));

  const rootSelectors = [...rootCss.matchAll(/(^|\n)\s*(:root(?:\[data-theme=["']light["']\])?)\s*\{/g)].map(match => match[2]);
  const tokenRows = [...rootCss.matchAll(/(--[0-9a-f]{6})\s*:\s*(#[0-9a-f]{6})\s*;/gi)];
  const tokenName = name => name.replace(/^--/, '').toLowerCase();
  const tokenValue = value => value.slice(1).toLowerCase();
  const tokenMap = new Map(tokenRows.map(([, name, value]) => [name, value]));
  const paletteKeys = new Set([...tokenMap.keys()].map(tokenName));
  const noFixedAliases = !/--F[0-9a-f]{6}\s*:/i.test(rootCss);
  const rootBlocks = [...rootCss.matchAll(/(:root(?:\[data-theme=["']light["']\])?)\s*\{([\s\S]*?)\}/g)].map(match => ({ selector: match[1], body: match[2] }));
  const blockTokens = rootBlocks.map(block => new Map([...block.body.matchAll(/(--[0-9a-f]{6})\s*:\s*(#[0-9a-f]{6})\s*;/gi)].map(([, name, value]) => [name, value])));
  const lightDarkMatch = rootBlocks.length === 2 && blockTokens[0].size === blockTokens[1].size
    && [...blockTokens[0]].every(([name, value]) => blockTokens[1].get(name) === value);
  const rootOnlyColorTokens = rootSelectors.length === 2
    && rootSelectors[0] === ':root' && rootSelectors[1] === ':root[data-theme="light"]'
    && tokenRows.length > 0
    && tokenRows.every(([, name, value]) => tokenName(name) === tokenValue(value))
    && noFixedAliases && lightDarkMatch
    && !/font(?:-family|-size|-weight)?\s*:|(?:^|[;{])\s*(?:width|height|min-width|min-height|max-width|max-height|padding|margin|gap|line-height)\s*:/im.test(rootCss);
  const tokens = new Set(tokenRows.map(([, name]) => name));
  const referencedTokens = [styleCss, supportCss].flatMap(source => [...source.matchAll(/var\((--[0-9a-f]{6})/gi)].map(match => match[1]));
  const everyColorReferenceDefined = referencedTokens.every(token => tokens.has(token));
  const noSemanticRootVariables = rootBlocks.every(block => !block.body.replace(/--[0-9a-f]{6}\s*:\s*#[0-9a-f]{6}\s*;/gi, '').trim());
  outcomes.push(result('css:canonical-color-only-root-palette', rootOnlyColorTokens && everyColorReferenceDefined && noSemanticRootVariables ? 'PASS' : 'FAIL',
    'Dark and light roots expose only the canonical six-digit color palette; F-prefixed aliases are absent and shared color references resolve.',
    { rootSelectors, colorTokenCount: paletteKeys.size, noFixedAliases, lightDarkMatch, referencedColorCount: referencedTokens.length, everyColorReferenceDefined, noSemanticRootVariables }));

  const configModuleExists = await fs.access(path.join(root, 'assets/js/system/config.js')).then(() => true).catch(() => false);
  const noConfigScriptReferences = !indexHtml.includes('system/config.js') && !terminalHtml.includes('system/config.js');
  const inlineHelpers = commandVersionSource.includes('const createCommandHelpers = dependencies =>')
    && commandVersionSource.includes('const commandHelpers =') === false
    && commandVersionSource.includes('commandHelpers = createCommandHelpers({')
    && commandVersionSource.includes('const currentSystemInfo =')
    && !commandVersionSource.includes('MUNITOS.commands.config');
  const commandHelpersAreSelfContained = !configModuleExists && noConfigScriptReferences && inlineHelpers;
  outcomes.push(result('commands:inline-shared-helper-architecture', commandHelpersAreSelfContained ? 'PASS' : 'FAIL',
    commandHelpersAreSelfContained ? 'config.js is removed; shared helpers live before command executors in commands.js and both entrypoints load one command source.' : 'The helper module is still external or commands.js still depends on a config registry.',
    { configModuleExists, noConfigScriptReferences, inlineHelpers }));

  const themeContract = uiVersionSource.includes('const initializeTheme =')
    && uiVersionSource.includes('Preferences.json')
    && indexHtml.includes('data-munitos-critical')
    && terminalHtml.includes('data-munitos-critical')
    && !indexHtml.includes('munitos.settings.visual.v1')
    && !terminalHtml.includes('munitos.settings.visual.v1')
    && !indexHtml.includes('assets/js/system/theme.js')
    && !terminalHtml.includes('assets/js/system/theme.js')
    && !await fs.stat(path.join(root, 'assets/js/system/theme.js')).then(() => true).catch(() => false)
    && supportCss.includes('justify-content:safe center')
    && supportCss.includes(':root[data-theme="light"] #munitos-recovery-runtime')
    && styleCss.includes('background: var(--000000)')
    && styleCss.includes('background: var(--ffffff)');
  outcomes.push(result('theme:ui-owned-dark-default-light-bootstrap-and-centered-bios', themeContract ? 'PASS' : 'FAIL',
    'Theme startup is owned by ui.js with an inline pre-paint bootstrap; no separate theme.js module is loaded.', { themeContract }));
  const settingsSource = await fs.readFile(path.join(root, 'assets/js/apps/settings/settings.js'), 'utf8');
  const hueMinimumTwoSeconds = settingsSource.includes('clamp(source.hueSpeed, 2, 60, 20)')
    && settingsSource.includes('Math.max(1, settings.hueSpeed / 2)')
    && !settingsSource.includes('requestAnimationFrame(animateLiveHue)')
    && /min="2"[^>]*data-settings-hue-speed/.test(settingsSource)
    && settingsSource.includes('clamp(target.value, 2, 60, 20)');
  outcomes.push(result('settings:hue-cycle-minimum-two-seconds', hueMinimumTwoSeconds ? 'PASS' : 'FAIL',
    hueMinimumTwoSeconds ? 'Live Hue/background cycling cannot be configured faster than a 2-second cycle.' : 'The Hue speed control still permits a cycle shorter than two seconds.', { hueMinimumTwoSeconds }));
  const settingsStructure = {
    storeHeading: settingsSource.includes('<header class="store-header"><div><h1>MUNITOS SETTINGS</h1></div></header>'),
    fixedWelcomeArt: settingsSource.includes('<div class="store-feature-art"><strong>Welcome, sir.</strong></div>'),
    interfaceMerged: settingsSource.includes('Appearance &amp; effects') && !settingsSource.includes('data-settings-tab') && !settingsSource.includes('settings-navigation'),
    systemPanelRemoved: !settingsSource.includes('settings-panel-system') && !settingsSource.includes('Runtime status') && !settingsSource.includes('updateSystemStatus'),
    settingsUsesVfsState: settingsSource.includes('MUNITOSCoreAPI') && settingsSource.includes('Preferences.json') && settingsSource.includes('filesystem.write') && settingsSource.includes('filesystem.readBytes')
  };
  outcomes.push(result('settings:store-branding-merged-sections-and-system-removal', Object.values(settingsStructure).every(Boolean) ? 'PASS' : 'FAIL',
    'Settings keeps the Store header and merged sections while storing durable preferences and custom wallpaper files in the VFS.', settingsStructure));

  const isolationDefense = {
    isolationModuleDeleted: !await fs.stat(path.join(root, 'assets/js/system/Isolation.js')).then(() => true).catch(() => false),
    noIsolationScriptInEntrypoints: !indexHtml.includes('assets/js/system/Isolation.js') && !terminalHtml.includes('assets/js/system/Isolation.js'),
    directPackageBridgePresent: kernel.includes('createDirectPackageApi') && kernel.includes("execution: 'direct'"),
    antivirusStillIntegrated: kernel.includes('scanPackage'),
    explicitInstallConfirmation: kernel.includes('skipConfirmation') && kernel.includes('requestQuestion')
  };
  outcomes.push(result('packages:isolation-module-removed-and-antivirus-kept', Object.values(isolationDefense).every(Boolean) ? 'PASS' : 'FAIL',
    'The obsolete package isolation module is absent; the package runtime is direct while antivirus analysis and install confirmation remain.', isolationDefense));

  const hybridManifest = JSON.parse(await fs.readFile(path.join(root, 'assets/js/system/vfs.json'), 'utf8'));
  const hybridWindowsPaths = ['/mnt/c/Windows/System32','/mnt/c/Windows/SystemApps','/mnt/c/Windows/servicing/Packages','/mnt/c/Program Files','/mnt/c/ProgramData','/mnt/c/ProgramData/Microsoft/Windows/Start Menu/Programs','/mnt/c/Users/munitos/AppData/Local/Microsoft/Windows/Explorer','/mnt/C:'];
  const hybridLinuxPaths = ['/etc/apt','/etc/ssh','/etc/sysctl.d','/etc/NetworkManager','/usr/share/fonts','/usr/share/icons','/usr/share/munitos/schemas','/var/log/journal','/var/log/audit','/var/lib/systemd','/home/munitos/.config','/home/munitos/.local/share/Trash'];
  const hybridEntries = flattenVfsTree(hybridManifest);
  const hybridVfsPathSet = new Set(hybridEntries.map(entry => entry.path));
  const vfsFilesHaveContentSource = hybridEntries.filter(entry => entry.type === 'file').every(entry => typeof entry.content === 'string' || (entry.content && typeof entry.content === 'object' && ('$ref' in entry.content || '$template' in entry.content)) || typeof entry.contentBase64 === 'string');
  const hybridCounts = { entries: hybridEntries.length, directories: hybridEntries.filter(entry => entry.type === 'directory').length, files: hybridEntries.filter(entry => entry.type === 'file').length, dynamic: hybridEntries.filter(entry => entry.type === 'dynamic').length };
  const hybridVfsTree = hybridManifest.format === 'MUNITOS.FS.Tree' && hybridVfsPathSet.has('/home/munitos/Desktop/File Explorer.desktop') && hybridWindowsPaths.every(path => hybridVfsPathSet.has(path)) && hybridLinuxPaths.every(path => hybridVfsPathSet.has(path)) && vfsFilesHaveContentSource && hybridCounts.entries >= 500 && hybridCounts.directories >= 300 && hybridCounts.files >= 120;
  outcomes.push(result('vfs:expanded-hybrid-linux-windows-tree', hybridVfsTree ? 'PASS' : 'FAIL',
    'The nested VFS tree exposes the Linux hierarchy and Windows-compatible C: namespace; file contents support static strings, live variable expressions and binary payloads.',
    { ...hybridCounts, hybridVfsTree, vfsFilesHaveContentSource }));

  const validVariableExpression = value => Boolean(value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === 1
    && (typeof value.$ref === 'string' || typeof value.$template === 'string')
    && (value.$ref == null || Object.prototype.hasOwnProperty.call(hybridManifest.variables || {}, value.$ref)));
  const inspectVfsNode = node => {
    if (!node || typeof node !== 'object' || Array.isArray(node)) return false;
    if (!['directory','file','dynamic','symlink','fifo'].includes(node.type)) return false;
    if (!(typeof node.name === 'string' || validVariableExpression(node.name))) return false;
    if (node.type === 'directory') return Array.isArray(node.children) && node.children.every(inspectVfsNode);
    if (Object.prototype.hasOwnProperty.call(node, 'children')) return false;
    if (Object.prototype.hasOwnProperty.call(node, 'content') && !(typeof node.content === 'string' || validVariableExpression(node.content))) return false;
    return true;
  };
  const inspectVariableFields = (node, found = { directoryRef: false, fileTemplateName: false, contentTemplate: false }) => {
    if (node.type === 'directory' && node.name?.$ref === 'system.primaryUsername') found.directoryRef = true;
    if (node.type === 'file' && typeof node.name?.$template === 'string' && node.name.$template.includes('{{system.hostname}}')) found.fileTemplateName = true;
    if (node.type === 'file' && typeof node.content?.$template === 'string') found.contentTemplate = true;
    for (const child of node.children || []) inspectVariableFields(child, found);
    return found;
  };
  const variableFields = inspectVariableFields(hybridManifest.root);
  const treeVariableModelValid = inspectVfsNode(hybridManifest.root)
    && variableFields.directoryRef && variableFields.fileTemplateName && variableFields.contentTemplate;
  outcomes.push(result('vfs:fixed-tree-with-live-variable-fields', treeVariableModelValid ? 'PASS' : 'FAIL',
    'Filesystem structure is fixed and nested; only node-name and file-content fields can reference declared live variables.',
    { treeVariableModelValid, ...variableFields, variableCount: Object.keys(hybridManifest.variables || {}).length }));

  const [fileExplorerSource, fileExplorerCss, notepadSource, notepadCss, storeSource, scriptCoreSource] = await Promise.all([
    'assets/js/apps/fileexplorer/fileexplorer.js',
    'assets/js/apps/fileexplorer/fileexplorer.css',
    'assets/js/apps/notepad/notepad.js',
    'assets/js/apps/notepad/notepad.css',
    'assets/js/apps/munitos/munitos.js',
    'assets/js/script.js'
  ].map(relative => fs.readFile(path.join(root, relative), 'utf8')));
  const explorerHasDriveSubsystem = fileExplorerSource.includes("label: 'This PC', path: '/mnt'") && fileExplorerSource.includes("label: 'Local Disk (C:)', path: '/mnt/c'");
  const uploadImplementation = fileExplorerSource.match(/const uploadFiles = async \(\) => \{[\s\S]*?\n    \};/)?.[0] || '';
  const explorerWithoutUpload = fileExplorerSource.replace(uploadImplementation, '');
  const notepadOpenBlock = fileExplorerSource.match(/const openInNotepad = async path => \{[\s\S]*?\n    };/)?.[0] || '';
  const associatedOpenBlock = fileExplorerSource.match(/const openAssociatedFile = async path => \{[\s\S]*?\n    };/)?.[0] || '';
  const explorerDelegatesContentToNotepad = Boolean(notepadOpenBlock && associatedOpenBlock)
    && !/fs\.read\s*\(/.test(notepadOpenBlock)
    && associatedOpenBlock.includes('return await openInNotepad(path)')
    && fileExplorerSource.includes('readApplicationIdFromFile')
    && fileExplorerSource.includes('MUNITOS.EXECUTABLE')
    && fileExplorerSource.includes('const openInNotepad = async')
    && (!uploadImplementation || /fs\.createFile\s*\(/.test(uploadImplementation) && /fs\.write\s*\(/.test(uploadImplementation))
    && explorerWithoutUpload.includes('await notepad.open(path)')
    && fileExplorerSource.includes('selectFolder: options => requestPicker')
    && fileExplorerSource.includes('selectFile: options => requestPicker');
  const responsiveContracts = {
    explorerTabletBreakpoint: /@media\s*\(max-width:\s*720px\)/.test(fileExplorerCss),
    explorerPhoneBreakpoint: /@media\s*\(max-width:\s*430px\)/.test(fileExplorerCss),
    explorerGridResponds: /@media\s*\(max-width:\s*720px\)[\s\S]*?\.fe-grid\s*\{/.test(fileExplorerCss)
      && /@media\s*\(max-width:\s*430px\)[\s\S]*?\.fe-grid\s*\{/.test(fileExplorerCss),
    explorerItemsIdleTransparent: /\.fe-item\s*\{[^}]*background:transparent/.test(fileExplorerCss),
    explorerHoverMatchesDesktop: fileExplorerCss.includes('background:rgba(255,255,255,.16)') && fileExplorerCss.includes('border-color:rgba(255,255,255,.18)') && styleCss.includes('background: rgba(255,255,255,.16)') && styleCss.includes('border-color: rgba(255,255,255,.18)'),
    explorerPickerPreservesChrome: !/toolbar\.hidden\s*=\s*true|locationBar\.hidden\s*=\s*true|sidebar\.hidden\s*=\s*true|footer\.hidden\s*=\s*true/.test(fileExplorerSource)
      && !/\.file-explorer-screen\[data-picker-mode\]\s+\.fe-sidebar\s*\{\s*display:\s*none/.test(fileExplorerCss)
      && ['back','up','refresh'].every(action => fileExplorerSource.includes(`add('${action}'`))
      && ['new','rename','delete','copy','cut','paste','info'].every(action => fileExplorerSource.includes(`add('${action}'`)),
    notepadPhoneBreakpoint: /@media\s*\(max-width:\s*480px\)/.test(notepadCss),
    notepadEditorAndStatusResponsive: /@media\s*\(max-width:\s*480px\)[\s\S]*?\.notepad-editor\s*\{/.test(notepadCss)
      && /@media\s*\(max-width:\s*480px\)[\s\S]*?\.notepad-statusbar\s+span\s*\{/.test(notepadCss)
  };
  const storeWelcomeIsStandalone = /<div class="store-feature-art"><strong>Welcome, sir\.<\/strong><\/div>/.test(storeSource)
    && !/<section[^>]*store-feature/.test(storeSource);
  const rootShortcutPaths = ['/etc','/home','/usr','/var','/tmp','/mnt','/mnt/c'];
  const quickAccessContract = {
    filesystemRootIsDefault: /pathInput\.value = '\/'/.test(fileExplorerSource) && /let currentPath = '\/'/.test(fileExplorerSource),
    recentFoldersPersisted: fileExplorerSource.includes("munitos.fileexplorer.recent-folders.v1") && fileExplorerSource.includes('persistRecentFolders()'),
    recentFoldersCappedAtFive: fileExplorerSource.includes('const MAX_RECENT_FOLDERS = 5') && (fileExplorerSource.match(/slice\(0, MAX_RECENT_FOLDERS\)/g) || []).length >= 2,
    recentFoldersValidateAgainstVfs: fileExplorerSource.includes('.filter(path => isQuickAccessDirectory(path))') && fileExplorerSource.includes("stat(path)?.kind === 'dir'"),
    recentFoldersTrackedOnNavigation: fileExplorerSource.includes('recordRecentFolder(target)'),
    homeShortcutRenamed: fileExplorerSource.includes("label: 'User files', path: HOME"),
    rootAndDriveShortcutsListed: rootShortcutPaths.every(path => fileExplorerSource.includes(`path: '${path}'`)),
    navGroupsDistinguishRecentAndPinned: fileExplorerSource.includes("nav.dataset.navGroup = recent ? 'recent' : caption === 'Personal' ? 'personal' : 'root'"),
    toolbarIsSingleLine: /\.fe-toolbar\s*\{[^}]*flex-wrap:nowrap/s.test(fileExplorerCss),
    toolbarScrollsHorizontally: /\.fe-toolbar\s*\{[^}]*overflow-x:auto/s.test(fileExplorerCss) && /\.fe-toolbar\s*\{[^}]*overflow-y:hidden/s.test(fileExplorerCss),
    toolbarScrollbarIsZeroWidth: fileExplorerCss.includes('.fe-toolbar::-webkit-scrollbar { width:0; height:0; display:none; }') && fileExplorerCss.includes('scrollbar-width:none'),
    toggleHasAccessibleState: fileExplorerSource.includes("add('quickAccess', 'Hide Quick access', 'sidebar', toggleQuickAccess)") && fileExplorerSource.includes("toggle.setAttribute('aria-pressed', String(!isVisible))"),
    hiddenStateExpandsWorkspace: fileExplorerCss.includes('.file-explorer-screen[data-quick-access="hidden"] .fe-workspace') && fileExplorerCss.includes('grid-template-columns: minmax(0, 1fr)') && fileExplorerCss.includes('.file-explorer-screen[data-quick-access="hidden"] .fe-sidebar')
  };
  outcomes.push(result('file-explorer:root-default-recent-folders-and-horizontal-toolbar', Object.values(quickAccessContract).every(Boolean) ? 'PASS' : 'FAIL',
    'File Explorer opens at /, keeps the five most recently visited valid folders, renames Home to User files, pins the five main POSIX locations plus This PC and C:, and provides a horizontally scrollable toolbar.', quickAccessContract));
  outcomes.push(result('apps:file-explorer-notepad-responsive-and-separation', explorerHasDriveSubsystem && explorerDelegatesContentToNotepad && Object.values(responsiveContracts).every(Boolean) && storeWelcomeIsStandalone ? 'PASS' : 'FAIL',
    'File Explorer exposes the VFS-backed This PC/C: drive view and never reads or writes file contents; Notepad owns content editing, folder-picker mode preserves navigation chrome while hiding file operations, both apps declare responsive breakpoints, and Store welcome art is standalone.',
    { explorerHasDriveSubsystem, explorerDelegatesContentToNotepad, responsiveContracts, storeWelcomeIsStandalone }));

  const notepadManifest = JSON.parse(await fs.readFile(path.join(root, 'assets/js/apps/notepad/notepad.json'), 'utf8'));
  const appFileAssociations = Array.isArray(notepadManifest.fileAssociations)
    && ['txt','md','log','json','ini','cfg'].every(extension => notepadManifest.fileAssociations.includes(extension))
    && notepadManifest.fileHandlerApi === 'MUNITOSNotepadAPI';
  const openWithContract = appFileAssociations
    && fileExplorerSource.includes("add('openWith', 'Open with'")
    && fileExplorerSource.includes('defaultApplications')
    && fileExplorerSource.includes('manager.openFile(applicationId, target)')
    && fileExplorerSource.includes('saveDefaultApplication(extension, applicationId)')
    && scriptCoreSource.includes('async openFile(id, filePath)')
    && scriptCoreSource.includes('fileHandlerApi');
  outcomes.push(result('apps:file-associations-open-with-vfs-defaults', openWithContract ? 'PASS' : 'FAIL',
    'Application manifests declare file associations and a trusted file-handler API; File Explorer filters installed compatible applications and persists defaults in its VFS configuration.',
    { appFileAssociations, openWithContract, fileAssociations: notepadManifest.fileAssociations || [], fileHandlerApi: notepadManifest.fileHandlerApi || '' }));

  const [terminalAppCss, terminalManifest] = await Promise.all([
    fs.readFile(path.join(root, 'assets/js/apps/terminal/terminal.css'), 'utf8'),
    fs.readFile(path.join(root, 'assets/js/apps/terminal/terminal.json'), 'utf8').then(JSON.parse)
  ]);
  const terminalCssOwnership = {
    appStylesAreScoped: terminalAppCss.includes('#TerminalCMD') && !/^\s*(?:html|body)\s*\{/m.test(terminalAppCss),
    terminalAppManifestLoadsItsOwnStylesheet: terminalManifest.css === 'terminal.css',
    standaloneTerminalLoadsItsAppStylesheet: terminalHtml.includes('assets/js/apps/terminal/terminal.css'),
    sharedXCssDoesNotDuplicateTerminalSelectors: !/(?:#TerminalCMD|\.term-input|\.transcript|\.prompt-row)/.test(supportCss),
    terminalHostResetRemainsSeparate: terminalHtml.includes('assets/css/terminalX.css') && terminalXCss.includes('html,') && terminalXCss.includes('body{')
  };
  outcomes.push(result('terminal:app-scoped-css-ownership', Object.values(terminalCssOwnership).every(Boolean) ? 'PASS' : 'FAIL',
    'Terminal internals remain in the app-scoped terminal.css; x.css does not duplicate those selectors, while the standalone terminal host keeps its separate html/body reset.', terminalCssOwnership));

  const popupWindowContract = {
    selectApi: scriptCoreSource.includes("select: options => this.windows.openPopup({ ...(options || {}), kind: 'select'"),
    uploadApi: scriptCoreSource.includes("upload: options => this.windows.openPopup({ ...(options || {}), kind: 'upload'"),
    modalShield: scriptCoreSource.includes('window-modal-shield') && scriptCoreSource.includes('owner.modalChildCount') && scriptCoreSource.includes('lockOwnerWindowId'),
    popupIdentityIndependentOfLaunch: /const identityAppId = String\(options\.appId/.test(scriptCoreSource) && /const ownerWindowId = String\(options\.ownerWindowId/.test(scriptCoreSource) && !scriptCoreSource.includes('POPUP_PARENT_WINDOW_NOT_OPEN'),
    popupLifetimeIndependent: /child\.openedFromWindowId === id \|\| child\.lockOwnerWindowId === id/.test(scriptCoreSource) && /releasePopupOwnerLock\(child, true\)/.test(scriptCoreSource) && !/close\(child\.id/.test(scriptCoreSource),
    detachedModalBecomesIndependent: /if \(detach\) \{[\s\S]*?popup\.modal = false;[\s\S]*?setAttribute\('aria-modal', 'false'\)/.test(scriptCoreSource) && /for \(const action of \['minimize', 'maximize'\]\)/.test(scriptCoreSource),
    childTaskbar: /taskbarList\(\)\s*\{\s*return \[\.\.\.this\.windows\.values\(\)\];/.test(scriptCoreSource),
    animationFrameDrag: /requestAnimationFrame/.test(scriptCoreSource) && /translate3d\(/.test(scriptCoreSource) && /applyPointerFrame/.test(scriptCoreSource),
    resizeUpdatesModalShield: /child\.modalShield\.style/.test(scriptCoreSource),
    explorerClipboardWatch: fileExplorerSource.includes("munitos:filesystem-change") && fileExplorerSource.includes('validateClipboard()'),
    uploadNameValidation: /validName\(file\.name, currentPath\)/.test(fileExplorerSource),
    customWallpaperIndexedDB: settingsSource.includes("indexedDB.open(ASSET_DB_NAME") && settingsSource.includes('CUSTOM_WALLPAPER_MAX_BYTES = 10 * 1024 * 1024') && settingsSource.includes('storeCustomWallpaper({ id, name,'),
    replaceWallpaperReload: /storeCustomWallpaper\(\{ id, name,[\s\S]*?slideshowSignature\s*=\s*'';/.test(settingsSource),
    findModelessPersistent: /titleSuffix:\s*'Find'[^}]*mode:\s*'optional'/s.test(notepadSource) && notepadSource.includes('Find Next') && notepadSource.includes('Find Previous'),
    printImplementation: notepadSource.includes('globalThis.print()') && notepadSource.includes('munitos-notepad-print-stage'),
    pageSetupRemoved: !notepadSource.includes('Page Setup') && !notepadSource.includes('pageSetup = { paper:')
  };
  outcomes.push(result('apps:popup-manager-upload-and-window-interaction', Object.values(popupWindowContract).every(Boolean) ? 'PASS' : 'FAIL',
    'Popup identity is independent from launch and ownership, modal children shield only their owner and survive creator closure; Select and Upload work; drag is animation-frame coalesced; File Explorer clears stale clipboard references; custom wallpapers persist in an IndexedDB gallery; Notepad Find and Print work while Page Setup is removed.',
    popupWindowContract));

  for (const relative of config.protectedFiles) {
    const exists = await fs.stat(path.join(root, relative)).then(stat => stat.isFile()).catch(() => false);
    outcomes.push(result(`protected:${relative}`, exists ? 'PASS' : 'FAIL', exists ? 'Protected internal test package source is preserved.' : 'Protected internal test package source is missing.'));
  }
  return outcomes;
}
