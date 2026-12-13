# MUNITOS 2.9.1 — Technical Audit & Fix Report

**Audit date:** 2026-12-12  
**Audited source:** MUNITOS 2.9.1 PASSWORD-ENABLED; VFS Tree migration build  
**Result:** 580 PASS / 0 FAIL / 0 SKIP / 0 BLOCKED  
**Test runtime:** Node.js v22.16.0, linux-x64  
**Latest test report:** `tests/reports/20261212T183405Z-25445/report.md`

## 1. Scope

The audit covered package installation, update, reinstallation, removal, dependency protection, registry-repair and recovery paths; `apt/pkg` command registration and installed-package accounting; filesystem API authorization; Core/Kernel/Worker/UI public API call sites; Notepad runtime behavior and styles; and the existing automated test harness.

This is a source and runtime audit against the supplied project and its offline QA harness. It is not a guarantee that every possible browser, network, or third-party-package failure has been eliminated.

## 2. Bugs fixed

### Package identity and installation state

1. **Case mismatch between URL filename and manifest identity.** A source such as `CanonicalPkg.js` could declare the canonical package ID `canonicalpkg`. The provisional filename-derived key and canonical manifest key could diverge during reinstall/update. The installer now resolves an existing package using its normalized source identity and canonical manifest ID before deciding that it is a duplicate. Regression coverage installs, reinstalls and updates this exact case.

2. **Stale registry record could block recovery.** Duplicate-install detection previously trusted an existing registry entry even when no active runtime module existed. A `restore-failed` entry could therefore block a fresh install with an “already installed” result. The check now considers the active runtime module after canonical identity resolution, allowing a real reinstall to restore the command.

3. **Failed update plus failed rollback could create a phantom install.** The previous failure path could swallow rollback failure and still put the package back into `installedPackages` and `pkgModules`, even if its command was no longer registered. The failure path now verifies restored command/export state. If restoration fails, it removes stale runtime and installed-index entries, records `restore-failed` with `enabled:false`, and allows a later clean installation. A regression test deliberately creates a command-name collision to force rollback failure, verifies the package is not reported as installed, and then verifies a new install works.

4. **`pkg update` could report a successful update as still pending.** The package hash refresh count was incremented on discovering a changed hash but not reduced after a successful install/commit. The count now reflects outstanding updates, and failure output includes the package failure code/reason.

5. **Installed index and registry reconciliation could be inaccurate.** Registry repair now reconstructs missing records from valid active runtime metadata and counts both records added to and removed from the installed index. `pkg inspect` now receives the transport metadata it already attempted to display.

### Filesystem API authorization

6. **Filesystem access policy was simplified for the VFS model.** Read, write, list, create, copy, archive, metadata and snapshot/restore operations are not gated by POSIX ownership, mode bits, ACLs or login state. The only destructive safety boundary is deletion/move/rename protection for seed/system nodes and directories containing protected descendants. Ordinary users can read and write `/etc/shadow` and `/etc/gshadow`; those files cannot be removed. This is a browser-runtime convenience policy, not a security boundary: writable system files can still be corrupted, and browser-origin data is inspectable by the browser user.

### Notepad

7. Removed the Notepad status-bar layout toggle completely. The bottom-right control, horizontal/stacked state, event handler, and all stacked-layout CSS have been deleted. The status bar remains a single horizontal row with its four information fields.

8. Updated Notepad styling toward Windows 10: Segoe UI typography, flatter menu/status surfaces, subtle dividers, square controls/dialogs, restrained focus blue and consistent hover/active states while retaining light/dark theme support.

9. Implemented the zoom shortcuts already represented by the UI: Ctrl/Meta + `+`, Ctrl/Meta + `-`, and Ctrl/Meta + `0`; Escape closes the active menu and returns focus to its trigger.

### Package command history and restored removal

The historical command inventory snapshots from versions 2.2.0 through 2.2.5 include `remove` in the `pkg` subcommand set. The 2.9.1 snapshot had dropped that subcommand even though the `apt` alias still routed to the `pkg` command. The 2.9.1 package subcommand list and help tree now include `remove` again. Both `apt remove PACKAGE` and `pkg remove PACKAGE` call the same Kernel removal path; this is not a help-only alias.

The oldest supplied public command inventory contains 190 canonical commands. Version 2.9.1 contains 196; the six additional catalogue entries are `battery`, `browserinfo`, `gpuinfo`, `networkinfo`, `screeninfo` and `storageinfo`. No canonical public command from the historical inventory was missing in 2.9.1. Some shell command execution classifications have changed over time, but those commands remain represented in the command catalogue.

### Dead code

Removed three private helpers with no callers: `isTamperEvent`, `getMissingPackagePrerequisites`, and `packageTargetList`. Public extension-facing APIs were not removed merely because the built-in apps do not call them.

## 3. Package lifecycle coverage

The revised suite exercises:

- local package install, antivirus scan and install approval;
- external URL package resolution and canonical manifest identity;
- duplicate-install protection and recovery from stale/restore-failed records;
- successful hash-changing update and command availability afterwards;
- malformed update source preserving the prior working package and trusted hash;
- update rollback failure, stale runtime cleanup, and subsequent successful reinstall;
- package source cache refresh, registry recovery and installed-index reconciliation;
- command registration collisions and package deactivation failure;
- `apt remove` and `pkg remove` through the same removal implementation;
- dependency protection: a prerequisite cannot be removed while an installed dependent requires it;
- safe abort when `deactivate()` fails, preserving the installed record and command;
- removal of package runtime module, command registration, installed index, registry record and package cache;
- reinstall after removal and the legacy `munitos PACKAGE on/off` negative contract;
- `pkg list`, inspect metadata and update-count reporting.

Current package lifecycle checks: **18/18 PASS**.

### Package removal behavior

`apt remove PACKAGE` and `pkg remove PACKAGE` remove one installed package at a time. Removal is blocked when another installed package lists it as a dependency, and it aborts without dropping the package record if the package's `deactivate()` cleanup fails. On success, the active module, exported global, package command, installed-index entry, registry entry, in-memory source snapshots and package cache entries are cleared. Source files and package-specific settings are retained so the package can be reinstalled without discarding its stored configuration. The command appears in the unified `help -f` tree.

## 4. API usage inventory

The following APIs have no direct production call site in the built-in apps/system code found by the call-site scan, but remain part of the exposed or tested integration surface:

| API | In-tree usage observation | Assessment |
|---|---|---|
| `MUNITOSFileSystemAPI.search` | No direct production call site found; exercised by API/engine tests. | Potential extension API; not safe to delete without contract review. |
| `MUNITOSFileSystemAPI.watch` | No direct production call site found; exercised by API/engine tests. | Potential extension API; useful for reactive integrations. |
| `MUNITOSWorkerAPI.cancel` | No built-in production call site found; `run` and `status` are actively used. | Unused by current first-party code, but may be an intentional worker-client API. |
| `MUNITOSWorkerAPI.dispose` | No direct app call site found; lifecycle cleanup is otherwise managed by the runtime. | Check whether the public hook is still required by external integrations. |
| `MUNITOSUIAPI.attach/render/clear/updatePrompt/updateCaret/focusInput/scrollToBottom/setStatus/dispose` | Terminal directly calls `initialize`; the other exposed methods have no direct first-party app call sites in the scan. | Appears to be a public UI integration bridge rather than dead app code. |
| `MUNITOSCoreAPI.state.subscribe` | No built-in consumer found; public state subscription is exercised by QA. | Keep if third-party/system extensions are supported; otherwise document or deprecate explicitly. |

**Recommendation:** document these methods as supported extension APIs or mark them deprecated with a versioned removal plan. Do not silently delete them based only on a zero-result in-tree call-site search.

## 5. Remaining risks / design decisions

### Critical — direct package execution is not a sandbox

`assets/js/system/kernel.js` executes package source using `Function(...)` in the host page. The package receives direct references to host APIs such as `window`, `document`, storage, `fetch`, Core, Kernel, filesystem and Worker APIs. Antivirus scanning and an install-confirmation dialog do not isolate JavaScript from the page. A package that is not trusted must be treated as arbitrary same-origin code with the privileges of the current page/session.

If untrusted third-party packages are a goal, use a real isolation boundary (for example a Worker or sandboxed iframe with a narrow message-based RPC surface), remove ambient host globals, and grant explicit capabilities. Do not describe the current direct runtime as a secure sandbox.

### High — factory reset is exposed as a callable Core API

`MUNITOSCoreAPI.lifecycle.reset()` is publicly exposed and the existing tests intentionally allow a regular authenticated session to invoke a non-origin-erasing factory reset. That reset tears down packages and resets the managed VFS. Only the more destructive `eraseOriginStorage:true` option has a root check. This appears to be an intentional current contract, but any package or script with access to the Core API can invoke it; the user-facing product should require explicit confirmation and the API contract should be reconsidered if third-party packages remain direct-execution code.

### Medium — package removal retains source and settings

Successful package removal clears the active runtime, command, package registry and package cache entries, but intentionally retains source files and package-specific settings. This preserves the local package source for reinstallation and avoids silently deleting settings. It is not a secure data-erasure or full-storage-purge operation; the CLI success output explicitly reports that retention.

### Verification limitation — visual browser testing

The repository's Visual Chromium E2E layer is marked removed. Notepad's new behavior was tested against the actual source using the project's DOM/runtime integration harness, including the fixed single-row status bar and keyboard zoom behavior. The final CSS was not pixel-compared using real Chromium screenshots or a cross-browser visual matrix. The appearance should therefore receive a final manual browser check at desktop and mobile widths.

## 6. Final QA result

Latest full run (2026-12-12T18:34:05Z):

- **580 PASS**
- **0 FAIL**
- **0 SKIP**
- **0 BLOCKED**
- 196/196 dynamically discovered command checks passed
- 19/19 Worker tasks covered
- 18/18 package lifecycle checks passed
- 20/20 UI integration checks passed
- 11/11 Desktop Shell checks passed
- 36/36 direct filesystem-engine checks passed
- 7/7 runtime API discovery checks passed
- 7/7 password-management checks passed
- 7/7 BIOS Recovery DOM checks passed
- static code-quality scan: 0 findings across 113 project files
- frozen-path integrity: 26/26 protected files match the SHA-256 manifest

The final test report is preserved at `tests/reports/20261212T183405Z-25445/report.md`.

## 7. VFS tree migration and system integration

The initial filesystem definition has been migrated from the former flat manifest to `assets/js/system/vfs.json` schema 7 (`MUNITOS.FS.Tree`). The manifest now contains a nested, fixed directory hierarchy with 542 nodes: 340 directories, 176 static files, 14 provider-backed dynamic files and 12 symbolic links. Seven declared runtime providers are available for hostname, username, primary username, home, locale, version and UID.

Dynamic expressions are deliberately restricted to node values: `name`, `content` and symbolic-link `target`. The tree structure (`type`, `children`, node placement and metadata) remains static. Undefined variables, duplicate sibling names, invalid node types and expressions in structural fields are rejected by the compiler and covered by source-contract tests.

The filesystem engine compiles the nested tree and retains migration support for schema 4, 5 and 6 snapshots. A migration reseeds missing current system nodes without overwriting existing user data. Windows drive paths are resolved through the path adapter into the canonical POSIX tree; Windows profile folders are symbolic aliases to the same `/home/{username}` folders, not duplicated copies.

Normal VFS operations are not gated by POSIX ownership, mode, ACL metadata or login state. Read, write, list, create, copy, archive, metadata, snapshot and restore operations remain available. Deletion, move and rename are blocked for protected seed nodes; recursive directory deletion is blocked if any protected descendant exists. User-created, unprotected nodes remain deletable. Browser storage capacity/node limits remain as resource-safety controls and are not access-control restrictions.

Long-lived system settings have been connected to files in the VFS, including BIOS state, user preferences, Terminal preferences, Desktop preferences, File Explorer recent folders and default application associations, package registry/cache data and application registry/launcher descriptors. Legacy browser-storage data is imported through compatibility migration paths. Some LocalStorage/SessionStorage access remains intentionally for explicit browser-storage inspection, browser restart/boot handoff and legacy package compatibility; it is not the canonical store for the newly migrated MUNITOS settings.

Desktop shortcuts are `.desktop` files stored in the user's VFS Desktop directory. The Desktop reads the directory instead of constructing shortcuts solely from a static icon list. Windows-style `.exe` support is implemented as a MUNITOS virtual launcher descriptor resolved through the trusted application registry; it is not native Windows PE execution. File Explorer reads VFS metadata and icon bytes, supports the registered launcher descriptors and desktop entries, and stores Open With defaults in the user's VFS configuration.

Fake or non-running active VFS entries were cleaned up: invalid example APT repositories and placeholder hostnames were removed; a sample polkit rule and systemd service were moved to explicitly named examples; stale duplicate app/session settings and unused cloud-sync placeholder nodes were removed. The browser runtime does not claim that a systemd daemon or real Windows installation is running.

Detailed schema and runtime boundaries are documented in `VFS-ARCHITECTURE.md`. The automated suite explicitly checks the fixed nested tree/live-value contract, old-snapshot migration, unrestricted VFS access with deletion-only protection, Windows path aliasing, BIOS boot-state persistence, Desktop preference live updates, File Explorer associations and launcher behavior.
