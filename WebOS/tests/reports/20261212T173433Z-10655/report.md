# MUNITOS QA report

- Version: 2.9.1
- Run: 20261212T173433Z-10655
- Started: 2026-12-12T17:34:33.069Z
- Node: v22.16.0
- Platform: linux-x64
- Overall: **FAIL**

| Status | Count |
|---|---:|
| PASS | 61 |
| FAIL | 42 |
| SKIP | 0 |
| BLOCKED | 0 |

## Results

| Status | Check | Summary |
|---|---|---|
| PASS | preflight:node-version | Node.js v22.16.0 satisfies the required runtime. |
| PASS | preflight:project-files | All required project entrypoints, runtime modules and replacement integration suites are present. |
| PASS | preflight:runtime-dependency-isolation | Test tooling is isolated under tests/; no root package.json was introduced. |
| PASS | preflight:offline-test-tooling | The test runner uses only the Node.js built-in modules and requires no npm download or browser package. |
| PASS | preflight:capability-contracts | Capability matrix has explicit required/optional classifications and fallback documentation. |
| PASS | code-quality | Read-only code quality scan: 0 finding(s) across 113 project files. |
| FAIL | source-contracts:suite-exception | source-contracts suite threw an unexpected error. |
| PASS | integrity:clean-snapshot | A complete, unchanged SHA-256 snapshot is accepted. |
| PASS | integrity:modified-file-detected | Changing one protected file produces an explicit hash mismatch. |
| PASS | integrity:system-and-pkg-are-protected | System and package runtime files are included in the immutable snapshot. |
| PASS | integrity:added-file-detected | An unlisted protected file is reported as an added path. |
| PASS | integrity:missing-file-detected | Deleting a listed protected file is reported as missing. |
| PASS | integrity:malformed-row-rejected | Malformed hash rows are rejected rather than silently ignored. |
| PASS | integrity:duplicate-path-rejected | Duplicate manifest paths are reported as an error. |
| PASS | integrity:path-traversal-rejected | Manifest paths cannot escape the protected directory roots. |
| PASS | integrity:untrusted-root-rejected | Manifest entries outside the frozen roots are rejected. |
| PASS | integrity:symlink-rejected | Symbolic links inside protected roots are detected. |
| PASS | integrity:documents-output-whitelist | The release documents directory contains the required help output and rejects unrelated files. |
| PASS | integrity:documents-output-required | The requested help output file cannot be silently omitted. |
| PASS | integrity:documents-directory-required | A missing documents directory is rejected. |
| FAIL | integrity:release-snapshot-current | The current MUNITOS release snapshot does not match the protected files. |
| PASS | package-test:manifest | The minimal test package exposes only the PAQ command and has no permissions field. |
| PASS | package-test:activate | test.activate(api) returns the single direct-runtime root command handler. |
| PASS | package-test:paq | test paq verifies direct execution and the standard APIs with successful output. |
| PASS | package-test:question-always-available | The standard api.question function is present; no fallback command is required. |
| PASS | package-testdependent:manifest | testdependent keeps only its useful dependency PAQ check and declares no permissions. |
| PASS | package-testdependent:direct-api | The dependent package can use the direct host APIs and the always-present question API. |
| PASS | wpcrack:read-only-package-contract | wpcrack is a read-only public WordPress diagnostic package with no credential or vulnerability-testing commands. |
| PASS | wpcrack:uses-cors-envelope | wpcrack uses POST /api/proxy with GET in the JSON envelope for only the public homepage and REST index. |
| PASS | filesystem:public-api | The filesystem exposes the reviewed 21-method public contract without accidental API growth or duplicate aliases. |
| FAIL | filesystem:engine-unexpected-error | The isolated real filesystem engine threw unexpectedly. |
| FAIL | api-discovery:e2e | خودکارسازی کشف و اجرای APIها با خطا مواجه شد. |
| PASS | worker:task-catalog-coverage | 19/19 source-declared Worker tasks have executable runtime cases. |
| FAIL | worker:suite-exception | Worker runtime test suite terminated unexpectedly. |
| FAIL | lifecycle:unexpected-error | Core lifecycle E2E terminated unexpectedly. |
| PASS | lifecycle:qa-host-intrinsics | Core lifecycle and factory reset did not mutate host-realm JavaScript intrinsic prototypes. |
| FAIL | password:runtime-unexpected-error | Password-management runtime validation terminated unexpectedly. |
| PASS | http:index.html:served | index.html is served as a complete HTML document over the local HTTP server. |
| PASS | http:terminal.html:served | terminal.html is served as a complete HTML document over the local HTTP server. |
| PASS | http:css-url-references | All 0 discovered local CSS url() resources were served successfully; no CSS image URLs are required because shell controls use inline SVG. |
| PASS | http:entrypoint-local-references | All 18 local references used by both entrypoints were served successfully. |
| PASS | http:mime:assets/js/system/core.js | assets/js/system/core.js is served with the expected MIME type and non-empty content. |
| PASS | http:mime:assets/css/style.css | assets/css/style.css is served with the expected MIME type and non-empty content. |
| PASS | http:mime:assets/js/system/vfs.json | assets/js/system/vfs.json is served with the expected MIME type and non-empty content. |
| PASS | http:security-headers | Static responses include nosniff and no-store headers. |
| PASS | http:head-method | HEAD returns the same resource metadata without a response body. |
| PASS | http:method-allowlist | The static server rejects methods other than GET and HEAD. |
| PASS | http:not-found | A nonexistent path returns HTTP 404. |
| PASS | http:path-traversal-block | Encoded path traversal cannot read files outside the MUNITOS project root. |
| PASS | http:no-directory-listing | Directory requests do not expose a file listing. |
| PASS | http:root-entrypoint | The root URL resolves to index.html. |
| PASS | harness:result-reserved-fields | Diagnostic metadata cannot overwrite the canonical result id, status, or summary. |
| PASS | harness:command-case-schema | 196 command scenarios satisfy the complete execution schema. |
| PASS | commands:source-catalog-case-coverage | All 196 source commands have behavioural scenarios; the command catalogue owns three blocked parent commands and three restricted argument forms. |
| PASS | commands:compact-category-free-catalog | Static command definitions use compact keys, omit default mutation flags and carry no per-command category metadata. |
| PASS | commands:three-letter-handlers-and-inline-short-callbacks | All command executor references use three-letter names, help uses rch, and simple commands use inline c callbacks. |
| PASS | harness:capability-contract-schema | Capability matrix has unique names and valid required/optional classifications. |
| PASS | documents:release-help-output | The requested complete help -f output is present in documents and contains the restored package-removal commands. |
| PASS | harness:legacy-runners-removed | Legacy test runners are not present in the rebuilt active tests/ tree. |
| PASS | harness:module-syntax | 32 test modules passed Node syntax validation. |
| PASS | harness:style-warning-scan-absent | No line-length, whitespace or final-newline warning scanner is present in the code-quality checker. |
| FAIL | package-e2e:unexpected-error | Direct package installation/update scenarios threw unexpectedly. |
| FAIL | package-source:dynamic-local-name-and-direct-api | Dynamic package source test threw unexpectedly. |
| FAIL | package-e2e:restore-failed-install-recovery | Restore-failed package recovery scenario threw unexpectedly. |
| FAIL | package-e2e:case-insensitive-manifest-identity-update | Case-insensitive external package update scenario threw unexpectedly. |
| FAIL | package-e2e:failed-update-rollback-does-not-create-phantom-install | Failed-update rollback recovery scenario threw unexpectedly. |
| FAIL | wpcrack:installed-through-antivirus-flow | wpcrack install verification threw unexpectedly. |
| FAIL | package-lifecycle:unexpected-error | Direct package lifecycle scenarios threw unexpectedly. |
| FAIL | command-inventory:unexpected-error | Command inventory contract could not complete. |
| FAIL | help:unexpected-error | The help runtime suite terminated unexpectedly. |
| FAIL | hardware:unexpected-error | The managed hardware information suite terminated unexpectedly. |
| FAIL | command-semantics:unexpected-error | Command semantics regression suite threw unexpectedly. |
| FAIL | munitos-subcommands:unexpected-error | MUNITOS subcommand regression suite threw unexpectedly. |
| FAIL | commands:runtime-suite-unexpected-error | The live command execution suite terminated unexpectedly. |
| PASS | ui:index.html:recovery-visible | Actual BIOS source constructed the Recovery UI for index.html in an isolated DOM. |
| PASS | ui:index.html:first-run-action | The real first Recovery button handler navigated to run-light-munitos for index.html. |
| PASS | ui:index.html:second-run-action | The real second Recovery action dispatched the boot event and removed Recovery for index.html. |
| PASS | ui:terminal.html:recovery-visible | Actual BIOS source constructed the Recovery UI for terminal.html in an isolated DOM. |
| PASS | ui:terminal.html:first-run-action | The real first Recovery button handler navigated to run-light-munitos for terminal.html. |
| PASS | ui:terminal.html:second-run-action | The real second Recovery action dispatched the boot event and removed Recovery for terminal.html. |
| PASS | ui:bios-profile-icons-responsive-parity | Profile selection uses the same responsive choice-grid as Country / Region; all profile and action SVGs exist and Start branding is theme-invariant. |
| FAIL | ui:desktop-deferred-eager-registration | Desktop startup waits for the actual deferred Settings and Terminal modules before registering eager applications. Failed. |
| FAIL | ui:desktop-late-module-registration | Desktop remains bootable when its script is evaluated after DOMContentLoaded and loads application modules on demand. Failed. |
| FAIL | ui:boot-after-origin-erase-terminal-mount | A fresh page load after a full origin-data erase re-seeds boot-critical Linux files, initializes Core and mounts Terminal without ENOENT. Failed. |
| FAIL | ui:file-explorer-notepad-picker | File Explorer is a content-free file browser with independent picker APIs; Notepad alone opens, edits and saves file contents. Failed. |
| FAIL | ui:desktop-terminal-app-mount | The actual Desktop Terminal app module mounted the actual UI source and reached READY state. Failed. |
| FAIL | ui:desktop-terminal-keyboard-path | Keyboard input events dispatched to the actual Terminal input execute real Core commands and render their output. Failed. |
| FAIL | ui:terminal-html-keyboard-path | The terminal.html host path attaches actual UI source and executes commands through keyboard events. Failed. |
| FAIL | ui:terminal-password-input-masking | The actual Terminal UI masks password input, excludes credentials from history, transcript and persisted browser state, and restores normal command input afterwards. Failed. |
| FAIL | ui:terminal-package-command-forwarding | The actual Terminal UI keyboard path forwards package-manager commands to Core and renders package inventory output. Failed. |
| FAIL | ui:munitos-runtime-subcommands | The actual UI-bound runtime provider serves status, cache, benchmark, clean and self-test commands through the real Terminal keyboard path. Failed. |
| FAIL | ui:terminal-keymap-and-tab-completion | Key Binding and Tab completion work through the actual Terminal input keydown handler and Core-managed state. Failed. |
| FAIL | ui:native-capability-fallbacks | Unavailable optional browser capabilities are handled by the documented MUNITOS managed-storage and degraded-mode contracts. Failed. |
| FAIL | desktop-shell:start-tiles-and-order | Start Screen tiles render from the application registry in complete, deterministic pairs with accessible labels. |
| FAIL | desktop-shell:start-tile-horizontal-pan | The five actual Start tiles keep their ordered three-pair layout and support hidden-scrollbar horizontal pointer panning. |
| FAIL | desktop-shell:file-explorer-notepad-integration | File Explorer, Notepad, and the shared child-window API preserve modal/modeless semantics, same-item-only double-click behavior, picker navigation, metadata, Help and Save As. |
| FAIL | desktop-shell:popup-owner-lifecycle-nesting | Popup identity is independent from the running app; only the declared owner is locked; arbitrarily nested modal chains and popup lifetimes remain valid when owners close. |
| FAIL | desktop-shell:menu-interaction | Start button, Escape, outside pointer and tile activation keep the Start Menu state consistent. |
| FAIL | desktop-shell:window-lifecycle-and-pointer-geometry | Window focus, taskbar state, minimize, restore, maximize, show-desktop, drag and resize work through real delegated events. |
| FAIL | desktop-shell:store-catalog-and-popup-deduplication | The Store exposes only the five functional apps and a repeated click focuses the existing details popup instead of stacking duplicates. |
| FAIL | desktop-shell:json-catalog-validation-and-startup-isolation | All App manifests and assets are discovered from the JSON catalogue, Settings initializes before desktop-ready, and opening the Store cannot mutate the wallpaper. |
| FAIL | desktop-shell:late-mount-cleanup | An application closed while its asynchronous mount is pending receives exactly one cleanup when mounting completes. |
| FAIL | desktop-shell:small-viewport-and-resize-fallback | New windows stay inside small desktop bounds and window resizing remains responsive without ResizeObserver. |

## Quality and coverage

- Files scanned: 113
- HTML / CSS / JavaScript / JSON: 2 / 9 / 49 / 22
- Structural findings: 0
- Commands discovered: not available
- Commands executed: not available
- Commands passed: not available
- Commands failed: not available
- Worker tasks covered: 19/19
- Package lifecycle checks: 0/5
- UI/runtime integration checks: 7/19
- Public runtime API functions dynamically discovered and contract-mapped: not available
- Desktop Shell integration checks: 0/10

## Dynamic API discovery and execution

- The API audit discovers every global `MUNITOS*API` surface dynamically, including File Explorer and Notepad, then recursively inventories callable methods. New or removed surfaces/methods cause an inventory/coverage drift failure until a corresponding contract is added.
- Every discovered API function is inventoried and required to map to an explicit coverage contract. High-risk and common methods are exercised through actual runtime objects with valid/invalid inputs; filesystem paths include create/read/write/append/copy/move/rename/list/stat/size/remove against disposable VFS fixtures. App APIs are checked against exact public method contracts and launch/path guards. Destructive lifecycle/disposal calls run in isolated runtime instances.

## E2E scope and interpretation

- The visual Chromium E2E category was removed from the required suite because this host enforces a managed URLBlocklist that blocks all navigation. The host policy is not modified, and no security controls are bypassed.
- Recovery behavior is tested by executing the actual `assets/js/system/bios/bios.js` source in an isolated event-driven DOM, clicking both actual Recovery actions, and observing the real launch event and cleanup for both entrypoints.
- Terminal UI behavior is tested by executing the actual `assets/js/system/ui.js` and `assets/js/apps/terminal/terminal.js` sources, mounting the actual app module, dispatching input and Enter key events, and verifying output rendered in the real UI transcript. The standalone `terminal.html` host path is separately exercised.
- Desktop Shell behavior is tested by executing the actual `assets/js/script.js` source, including JSON-driven app catalogue, app installation and confirmation, accessibility state, window focus/taskbar state, minimize/maximize, Show Desktop restore, pointer drag/resize, small-viewport constraints and asynchronous cleanup.
- The runtime suites exercise the actual Core, Kernel, command registry, Worker tasks, managed filesystem, direct package loader and lifecycle, dependency handling and cleanup in fresh JavaScript contexts. Isolation checks include constructor-chain dynamic-code escape paths, but native browser CSP and opaque-origin enforcement remain outside the headless harness.
- A real local HTTP server suite checks both entrypoints, all local references, MIME types, headers, method allowlists, missing resources, directory listing protection and encoded path traversal.
- The headless DOM harness does not claim pixel rendering, browser chrome, browser-enforced CSP or real browser permission prompts. Those visual/native browser checks are outside the final test scope, not hidden passes.

## Replaced browser-check mapping

- `browser:recovery-visible` → ui:index.html:recovery-visible, ui:terminal.html:recovery-visible
- `browser:recovery-first-run` → ui:index.html:first-run-action, ui:terminal.html:first-run-action
- `browser:recovery-second-run` → ui:index.html:second-run-action, ui:terminal.html:second-run-action
- `desktop:terminal-ready` → ui:desktop-terminal-app-mount
- `terminal:browser-command-suite` → ui:desktop-terminal-keyboard-path, ui:terminal-html-keyboard-path, commands:all-registered-executed
- `packages:browser-isolated-lifecycle` → package-e2e:*, package-dependency:*, ui:terminal-package-command-forwarding
- `capability:browser-native-matrix` → ui:native-capability-fallbacks, worker:task-catalog-coverage
- `browser:terminal-entrypoint` → ui:terminal-html-keyboard-path
- `browser:javascript-exceptions` → Recovery and Terminal UI console-error assertions
- `browser:http-requests` → http:* static server integration checks

## Capability fallback policy

- Required runtime facilities are tested as actual harness services and by their consuming subsystems.
- Optional browser facilities must not be faked as present. Where supported by the product, the suite verifies an explicit degraded-mode or fallback contract, including localStorage-backed managed filesystem persistence when IndexedDB is unavailable.

## Source fixes included in this build

- Fixed mount filesystem-type variable shadowing.
- Fixed setfacl username/group resolution to numeric UID/GID values required by the filesystem ACL API.
- Fixed tar extraction path validation when extracting to the filesystem root.
- Fixed CPIO archive path traversal validation for slash and backslash path segments.
- Fixed POSIX cksum vectors, basename suffix/multiple forms, cat directory diagnostics, and logical-line handling.
- Added Core-owned immutable per-command identity/CWD snapshots and made relative VFS path resolution clamp at the root.
- Preserved the invoked apt alias in diagnostics/help and removed the redundant package-install summary spacer.
- Fixed factory reset to await asynchronous package teardown before resetting the managed filesystem and session state.
- Implemented the supported MUNITOS managed CPIO create/list/extract round trip.
- Replaced isolated package execution with direct runtime execution; retained antivirus scanning and explicit install/update approval, and made package hash updates atomic.
- Restricted whole-origin rm reset to a single exact root operand; ordinary rm remains VFS-only.
- Added immutable SHA-256 enforcement for the frozen CSS, BIOS and image project paths, and refreshed the style.css digest to match the current release file without weakening verification.
- Hardened frozen-path validation against malformed rows, duplicate paths, path traversal, out-of-scope paths, symlinks, missing files, unlisted files and content drift.
- Expanded integrity regression tests and actual-source Desktop Shell integration coverage; the headless DOM harness now models inline window geometry for pointer interaction tests.
- Added Start Menu aria-controls and synchronized aria-expanded state across open, close, Escape, outside dismissal and app launch.
- Added VFS statistics cache invalidation and ordinary/mixed-root rm regression tests.
- Reorganized help into installed-package, system, alias and blocked-command sections using existing terminal color classes.
- Added browser-backed hardware, screen, battery, network and storage information commands; unavailable host-only details are reported explicitly.

A zero exit code requires every emitted test to PASS. The final suite emits no SKIP or BLOCKED results; failures remain failures and are never normalized to PASS.
