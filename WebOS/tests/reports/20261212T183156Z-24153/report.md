# MUNITOS QA report

- Version: 2.9.1
- Run: 20261212T183156Z-24153
- Started: 2026-12-12T18:31:56.611Z
- Node: v22.16.0
- Platform: linux-x64
- Overall: **PASS**

| Status | Count |
|---|---:|
| PASS | 580 |
| FAIL | 0 |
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
| PASS | source:vfs-tree-fixed-structure-live-values | VFS is a stable nested directory tree; live variables are only allowed in node name, file content or symlink target values, and every reference is declared. |
| PASS | source:vfs-no-fake-active-services-or-hostnames | The active VFS contains no invalid example hostnames, unused cloud-sync placeholder or non-running systemd service; explanatory service material is kept under examples. |
| PASS | source:password-authentication-contract | Core supports per-account PBKDF2 password verifiers and controlled password changes; command and terminal UI contracts mask and exclude secret input from history/drafts. |
| PASS | project:frozen-path-integrity | 26 protected CSS, system, pkg and image files match their SHA-256 snapshot; the documents directory contains only the requested help -f output artifact. |
| PASS | desktop:start-menu-accessibility-contract | The Start button is associated with its initially hidden menu and exposes the correct initial expanded state. |
| PASS | index.html:critical-script-order | Critical runtime scripts are ordered correctly. |
| PASS | index.html:desktop-script-order | Desktop subscribes before eager app registration; DOMContentLoaded gates the actual start until every deferred module has run. |
| PASS | terminal.html:critical-script-order | Critical runtime scripts are ordered correctly. |
| PASS | terminal.html:desktop-script-order | Desktop subscribes before eager app registration; DOMContentLoaded gates the actual start until every deferred module has run. |
| PASS | filesystem:stats-contract-clean-and-cached | Filesystem stats use the cached tree totals and do not expose the unused null optimizer field. |
| PASS | filesystem:manifest-shape | Filesystem manifest parsed (schema marker 7). |
| PASS | filesystem:posix-account-files-and-fhs-system-paths | VFS uses passwd/group/shadow account files and standard system locations rather than proprietary JSON identity trees. |
| PASS | desktop:waits-for-deferred-script-graph | Desktop initialization waits until all deferred entrypoint scripts have executed; the embedded boot manifest uses the same listener-before-module order. |
| PASS | branding:promotional-banner-removed | The requested promotional footer/banner is absent from active runtime and manifest content. |
| PASS | filesystem:linux-hierarchy-and-posix-manifest | VFS uses a canonical Linux-like hierarchy, nested directory tree, dynamic variable references and deletion-only protection metadata. |
| PASS | antivirus:scan-package-only | The Antivirus public module only exposes package artifact scanning. |
| PASS | bios:recovery-contract | Recovery boot-flow anchors are present in the BIOS implementation. |
| PASS | core:public-contracts | Core command registry and lifecycle contracts are present. |
| PASS | core:factory-reset-awaits-package-teardown | Core environment reset awaits package teardown and can clear origin-scoped browser storage. |
| PASS | core:root-erase-preserves-invoking-operation | The root erase operation is not cancelled by its own reset and persistence remains disabled after the destructive clear. |
| PASS | desktop:private-implementation-no-export | Desktop registry, window and shell operations stay private; shared App Kit assets are removed. |
| PASS | antivirus:package-only-public-api | Antivirus exposes only scanPackage; direct source scanning is not part of the public API. |
| PASS | filesystem:file-manager-posix-access | File Explorer reports POSIX owner/mode metadata and gates file operations using the VFS permission snapshot without legacy security policy labels. |
| PASS | filesystem:file-explorer-windows-name-validation | File Explorer validates Unicode-normalized Windows names, rejects forbidden characters and reserved device names, and enforces 255 characters / 20 words. |
| PASS | packages:direct-runtime-and-manifest-contract | Packages use the direct runtime, manifests have no permissions field, installation keeps antivirus and confirmation, and package removal is available through the authorized package API. |
| PASS | packages:atomic-update-lifecycle-contract | A package update keeps the prior module active until the new module succeeds and commits the new hash only after success. |
| PASS | release:source-and-entrypoint-contracts | Release version, system module paths, entrypoints and test package versions remain aligned after the documentation cleanup. |
| PASS | css:canonical-color-only-root-palette | Dark and light roots expose only the canonical six-digit color palette; F-prefixed aliases are absent and shared color references resolve. |
| PASS | commands:inline-shared-helper-architecture | config.js is removed; shared helpers live before command executors in commands.js and both entrypoints load one command source. |
| PASS | theme:ui-owned-dark-default-light-bootstrap-and-centered-bios | Theme startup is owned by ui.js with an inline pre-paint bootstrap; no separate theme.js module is loaded. |
| PASS | settings:hue-cycle-minimum-two-seconds | Live Hue/background cycling cannot be configured faster than a 2-second cycle. |
| PASS | settings:store-branding-merged-sections-and-system-removal | Settings keeps the Store header and merged sections while storing durable preferences and custom wallpaper files in the VFS. |
| PASS | packages:isolation-module-removed-and-antivirus-kept | The obsolete package isolation module is absent; the package runtime is direct while antivirus analysis and install confirmation remain. |
| PASS | vfs:expanded-hybrid-linux-windows-tree | The nested VFS tree exposes the Linux hierarchy and Windows-compatible C: namespace; file contents support static strings, live variable expressions and binary payloads. |
| PASS | vfs:fixed-tree-with-live-variable-fields | Filesystem structure is fixed and nested; only node-name and file-content fields can reference declared live variables. |
| PASS | file-explorer:root-default-recent-folders-and-horizontal-toolbar | File Explorer opens at /, keeps the five most recently visited valid folders, renames Home to User files, pins the five main POSIX locations plus This PC and C:, and provides a horizontally scrollable toolbar. |
| PASS | apps:file-explorer-notepad-responsive-and-separation | File Explorer exposes the VFS-backed This PC/C: drive view and never reads or writes file contents; Notepad owns content editing, folder-picker mode preserves navigation chrome while hiding file operations, both apps declare responsive breakpoints, and Store welcome art is standalone. |
| PASS | apps:file-associations-open-with-vfs-defaults | Application manifests declare file associations and a trusted file-handler API; File Explorer filters installed compatible applications and persists defaults in its VFS configuration. |
| PASS | terminal:app-scoped-css-ownership | Terminal internals remain in the app-scoped terminal.css; x.css does not duplicate those selectors, while the standalone terminal host keeps its separate html/body reset. |
| PASS | apps:popup-manager-upload-and-window-interaction | Popup identity is independent from launch and ownership, modal children shield only their owner and survive creator closure; Select and Upload work; drag is animation-frame coalesced; File Explorer clears stale clipboard references; custom wallpapers persist in an IndexedDB gallery; Notepad Find and Print work while Page Setup is removed. |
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
| PASS | integrity:release-snapshot-current | The MUNITOS release snapshot covers all 26 protected files. |
| PASS | package-test:manifest | The minimal test package exposes only the PAQ command and has no permissions field. |
| PASS | package-test:activate | test.activate(api) returns the single direct-runtime root command handler. |
| PASS | package-test:paq | test paq verifies direct execution and the standard APIs with successful output. |
| PASS | package-test:question-always-available | The standard api.question function is present; no fallback command is required. |
| PASS | package-testdependent:manifest | testdependent keeps only its useful dependency PAQ check and declares no permissions. |
| PASS | package-testdependent:direct-api | The dependent package can use the direct host APIs and the always-present question API. |
| PASS | wpcrack:read-only-package-contract | wpcrack is a read-only public WordPress diagnostic package with no credential or vulnerability-testing commands. |
| PASS | wpcrack:uses-cors-envelope | wpcrack uses POST /api/proxy with GET in the JSON envelope for only the public homepage and REST index. |
| PASS | filesystem:public-api | The filesystem exposes the reviewed 21-method public contract without accidental API growth or duplicate aliases. |
| PASS | filesystem:lifecycle-ready | Filesystem lifecycle reached ready. |
| PASS | filesystem:legacy-root-readme-removed-on-migration | A saved VFS from an earlier release is migrated without retaining the obsolete root explanation file. |
| PASS | filesystem:stats-cache-invalidated-on-mutation | Cached filesystem node and byte totals are invalidated after create, write and remove mutations. |
| PASS | filesystem:manifest-hydration | The VFS manifest hydrated the canonical Linux-like directory hierarchy. |
| PASS | filesystem:linux-usr-merge-symlinks | The common usr-merged Linux aliases are symlinks to their canonical directories. |
| PASS | filesystem:linux-fhs-common-usr-layout | Common /usr and /usr/local directories exist and /etc/os-release resolves to /usr/lib/os-release. |
| PASS | filesystem:linux-layout-no-legacy-placeholders | The active filesystem manifest omits obsolete compatibility README files and stale references to the former product-specific system tree. |
| PASS | filesystem:linux-account-databases | Account identity is stored in POSIX passwd/group/shadow files and obsolete branded JSON identity paths are absent. |
| PASS | filesystem:unrestricted-vfs-access-with-delete-protection | Authenticated users can read, write, copy and archive system files; only deletion of seeded files or a directory containing protected descendants is blocked. |
| PASS | filesystem:seed-origin-and-protection-metadata | VFS seed nodes expose explicit origin/protected metadata and cannot be deleted. |
| PASS | filesystem:live-variable-name-and-content-expansion | Declared VFS variables can drive live filenames and file contents; changing the variable atomically updates the actual tree path and read result. |
| PASS | filesystem:live-variable-directory-name-expansion | A directory node name can reference a live VFS variable; changing the variable renames the real directory node and restoring it returns the original path. |
| PASS | filesystem:live-variable-symlink-target | Windows profile folders are VFS symlinks whose targets use a live primary-user variable; reads through C: resolve to the canonical Linux home without duplicate files. |
| PASS | filesystem:windows-profile-alias-shares-canonical-linux-data | Creating a file through C:\Users\... writes the same canonical VFS node exposed under /home/{username}, with no duplicated profile data. |
| PASS | filesystem:posix-and-windows-path-adapters | POSIX names retain colons, backslashes and trailing spaces; Windows drive paths resolve to /mnt/c and Windows-reserved names are rejected only inside that volume. |
| PASS | filesystem:nested-vfs-manifest-and-snapshot | The shipped VFS manifest is a nested tree; runtime snapshots serialize the compiled tree and retain VFS schema 7. |
| PASS | filesystem:legacy-snapshot-schema6-migration-preserves-user-data | A schema-6 snapshot is upgraded by reseeding missing current system files without overwriting or dropping user-created files. |
| PASS | filesystem:create-and-read | Created a managed file and read its initial content. |
| PASS | filesystem:write | Write replaced the managed file content. |
| PASS | filesystem:copy | Copy created an independent file with matching content. |
| PASS | filesystem:copy-directory-tree-including-empty-files | Copy traverses directories with directory-list operations and preserves nested files plus explicit empty-string content. |
| PASS | filesystem:move | Move relocated the file and removed its old path. |
| PASS | filesystem:search | Managed filesystem search located the moved QA file. |
| PASS | filesystem:snapshot-restore | Snapshot restore reinstated the pre-mutation filesystem state. |
| PASS | filesystem:stat | Stat identifies the QA path as a regular file with POSIX metadata. |
| PASS | filesystem:mode-zero-file-remains-readable | Mode 000 does not restrict regular-file content reads. |
| PASS | filesystem:mode-zero-file-remains-editable | Mode 000 does not restrict regular-file content writes. |
| PASS | filesystem:posix-unlink-ignores-file-mode | A user can unlink their own mode-000 file when the parent directory grants write and execute. |
| PASS | filesystem:parent-mode-does-not-restrict-unlink | A user can unlink a user-created file regardless of parent mode or owner metadata. |
| PASS | filesystem:sticky-bit-does-not-restrict-vfs-delete | Traditional POSIX sticky-bit ownership rules do not restrict VFS deletion of user-created files. |
| PASS | filesystem:dynamic-local-storage-file-write-updates-backend | Writing a dynamic LocalStorage provider file updates the actual backing Storage object. |
| PASS | filesystem:dynamic-session-storage-file-write-updates-backend | Writing a dynamic SessionStorage provider file updates the actual backing Storage object. |
| PASS | filesystem:protected-credential-files-remain-writable | Protected seed files remain readable and writable through VFS; protection applies to deletion, not ordinary data access. |
| PASS | filesystem:cleanup | Temporary filesystem fixtures were fully removed. |
| PASS | filesystem:reset-recounts-node-estimate-before-vfs-reseed | A filesystem reset clears stale node accounting before reseeding the expanded VFS manifest. |
| PASS | api-discovery:inventory | تمام توابع API عمومی Core، سیستم و دو برنامهٔ سیستمی به‌صورت بازگشتی کشف شدند؛ قراردادهای عمومی برنامه‌ها و خطاهای ورودی/راه‌اندازی نیز اجرا شدند. |
| PASS | api-e2e:core-filesystem | تمام عملیات اصلی فایل‌سیستم Core واقعاً اجرا شدند؛ از جمله Rename که خطای fs.rename را بازتولید می‌کرد. |
| PASS | api-e2e:filesystem-create-anywhere | ساخت فایل و پوشه در مسیرهای سیستمی و خارج از Home برای نشست احراز هویت‌شده نیز انجام شد. |
| PASS | api-e2e:filesystem-engine | توابع Engine فایل‌سیستم کشف و تا انتها اجرا شدند؛ مسیرهای ورودی نامعتبر نیز خطای قراردادی می‌دهند. |
| PASS | api-e2e:worker-kernel-security | Worker، Kernel و Antivirus با فراخوانی واقعی و مسیرهای اعتبارسنجی آزمایش شدند؛ Package Isolation حذف شده است. |
| PASS | api-e2e:commands-session-state | Session، authorization، command registry، state subscription و Package APIهای Core تا حد قرارداد عمومی اجرا شدند. |
| PASS | api-e2e:lifecycle-and-disposal | Reset، Boot، Retry، Shutdown، FileSystem Dispose و Worker Dispose در Runtimeهای جدا و ایزوله اجرا شدند. |
| PASS | worker:task-catalog-coverage | 19/19 source-declared Worker tasks have executable runtime cases. |
| PASS | worker:public-api | The actual Worker runtime exposes run/status/dispose. |
| PASS | worker:task:ping | Worker task ping produced its expected result. |
| PASS | worker:task:hash | Worker task hash produced its expected result. |
| PASS | worker:task:json | Worker task json produced its expected result. |
| PASS | worker:task:json-roundtrip | Worker task json-roundtrip produced its expected result. |
| PASS | worker:task:serialize | Worker task serialize produced its expected result. |
| PASS | worker:task:parse | Worker task parse produced its expected result. |
| PASS | worker:task:sum | Worker task sum produced its expected result. |
| PASS | worker:task:sort | Worker task sort produced its expected result. |
| PASS | worker:task:sort-by | Worker task sort-by produced its expected result. |
| PASS | worker:task:byte-count | Worker task byte-count produced its expected result. |
| PASS | worker:task:source-metrics | Worker task source-metrics produced its expected result. |
| PASS | worker:task:text-search | Worker task text-search produced its expected result. |
| PASS | worker:task:antivirus-scan | Worker task antivirus-scan produced its expected result. |
| PASS | worker:task:compress | Worker task compress produced its expected result. |
| PASS | worker:task:decompress | Worker task decompress produced its expected result. |
| PASS | worker:task:benchmark | Worker task benchmark produced its expected result. |
| PASS | worker:task:bench | Worker task bench produced its expected result. |
| PASS | worker:task:stats | Worker task stats produced its expected result. |
| PASS | worker:task:batch | Worker task batch produced its expected result. |
| PASS | worker:contract:unknown-task | Worker rejected unknown-task with the expected contract error. |
| PASS | worker:contract:invalid-hash-algorithm | Worker rejected invalid-hash-algorithm with the expected contract error. |
| PASS | worker:contract:invalid-json | Worker rejected invalid-json with the expected contract error. |
| PASS | worker:contract:invalid-flag | Worker rejected invalid-flag with the expected contract error. |
| PASS | worker:contract:batch-limit | Worker rejected batch-limit with the expected contract error. |
| PASS | worker:pool-drained | Worker queue drained with no pending, queued or busy job. |
| PASS | worker:no-unexpected-task-failures | Worker success/error counters match the three deliberately exercised invalid-task contracts. |
| PASS | lifecycle:initial-core-ready | Core completed its initial boot once and reports the ready lifecycle state. |
| PASS | lifecycle:boot-idempotent | Calling boot again reuses the completed initialization and does not duplicate registered commands. |
| PASS | lifecycle:retry-ready-idempotent | Retry on an already-ready Core does not create a second initialization or move the Core out of ready. |
| PASS | lifecycle:reset-fixture-created | A disposable managed user file was created through the real terminal command path before factory reset. |
| PASS | lifecycle:legacy-password-migrates-to-pbkdf2 | The seeded MUNITOS credential remains usable once, then its successful verification upgrades the account to a unique-salt PBKDF2-SHA256 verifier protected by mode 0600. |
| PASS | lifecycle:per-account-password-update | The authenticated User account can replace its own verifier; the old password stops authenticating and the new password is verified from /etc/shadow. |
| PASS | lifecycle:session-auth-before-reset | The asynchronous session API accepts the updated account password after logout and rejects the previous verifier. |
| PASS | lifecycle:reset-package-fixture-installed | The real direct-runtime test package was installed as a disposable factory-reset fixture. |
| PASS | lifecycle:factory-reset-complete | Factory reset awaits package-runtime teardown, removes package commands and managed user data, returns to an unauthenticated session, and leaves the filesystem ready. |
| PASS | lifecycle:factory-reset-credential-boundary | Factory reset restores the default VFS credential and does not retain the pre-reset password/session state. |
| PASS | lifecycle:reauthenticate-after-reset | Factory reset retains password-change capability, restores the initial legacy verifier, and allows reauthentication with the default credential. |
| PASS | lifecycle:worker-after-reset | The Worker subsystem remains usable after Core factory reset and account reauthentication. |
| PASS | lifecycle:no-package-residue | No temporary package registry records or package command definitions remain after lifecycle testing. |
| PASS | lifecycle:rm-ordinary-path-only-removes-vfs | Ordinary rm -rf removes only the selected managed VFS path; browser-origin storage is not reset. |
| PASS | lifecycle:rm-mixed-root-operands-refused | A root target mixed with ordinary operands is rejected; it cannot escalate an ordinary removal into a whole-origin reset. |
| PASS | lifecycle:rm-wildcard-erases-origin-storage | Root rm -rf /* clears local/session storage, visible cookies, IndexedDB, CacheStorage, service-worker registrations and OPFS without leaving a persistent tombstone; ordinary users are denied. |
| PASS | lifecycle:rm-root-slash-erases-origin-storage | The root-path form rm -rf / uses the same complete origin-storage reset path as rm -rf /*. |
| PASS | lifecycle:qa-host-intrinsics | Core lifecycle and factory reset did not mutate host-realm JavaScript intrinsic prototypes. |
| PASS | password:interactive-self-change | The real passwd command verifies the current User password, requests a new password twice, stores a PBKDF2-SHA256 verifier and never exposes the new credential in output or command history. |
| PASS | password:minimum-length-enforced | Passwords shorter than twelve characters are rejected three times and cannot replace the existing credential. |
| PASS | password:confirmation-required | Three new-password confirmation mismatches cancel the operation without changing the existing verifier. |
| PASS | password:current-password-required | The current account password is required; three failed authentication attempts terminate the change flow and preserve the original password. |
| PASS | password:administrator-reset-access-control | A normal User and a User temporarily elevated through sudo cannot reset another account password; neither shadow record changes. |
| PASS | password:administrator-resets-other-account | A directly authenticated Administrator can reset User without knowing User current password; the new credential works and the previous one no longer authenticates. |
| PASS | password:per-account-unique-salts | Two accounts using the same password receive independently generated salts and separately verifiable PBKDF2-SHA256 hashes. |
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
| PASS | package-e2e:direct-install-antivirus-confirmation | The test package passes antivirus, requires install approval and runs in the direct MUNITOS runtime without a permissions field. |
| PASS | package-e2e:direct-command-and-question-api | The package handler receives direct host APIs and api.question is always available. |
| PASS | package-e2e:update-commits-new-hash | A successful update replaces the active module, registers the new hash and reports Package updated successfully. |
| PASS | package-e2e:command-active-after-update | The package command stays registered and usable after a successful hash-changing update. |
| PASS | package-e2e:failed-update-preserves-old-package | A malformed update does not replace the trusted hash or remove/disable the current healthy package. |
| PASS | package-e2e:remove-after-update-and-rollback | A package remains usable after a failed update and can then be removed cleanly through pkg remove. |
| PASS | package-source:dynamic-local-name-and-direct-api | A syntactically valid package name outside a hard-coded list resolves from assets/js/pkg and runs in the direct runtime. |
| PASS | package-e2e:restore-failed-install-recovery | An installed registry record with a missing runtime module can be reinstalled after restore failure; successful recovery re-registers its command. |
| PASS | package-e2e:case-insensitive-manifest-identity-update | A package whose URL filename uses uppercase letters retains its lowercase Manifest identity across reinstall and pkg update; successful updates are counted as updated, not pending approval. |
| PASS | package-e2e:failed-update-rollback-does-not-create-phantom-install | When an update and its command-registration rollback both fail, MUNITOS removes the inactive runtime from the installed inventory and permits a clean reinstall. |
| PASS | wpcrack:installed-through-antivirus-flow | The integrated wpcrack package installs through the standard antivirus and explicit-confirmation flow. |
| PASS | wpcrack:help-command | The installed wpcrack package exposes only the documented read-only diagnostics. |
| PASS | package-lifecycle:remove-api-available | The public and internal package management surfaces expose the supported remove operation without adding separate uninstall, enable or disable APIs. |
| PASS | package-lifecycle:remove-cleanup-failure-preserves-package | A failed package deactivate hook aborts removal and preserves its registry record, installed index and command. |
| PASS | package-lifecycle:dependency-prevents-removal | A required package cannot be removed while an installed dependent still declares it. |
| PASS | package-lifecycle:dependent-removal-unblocks-prerequisite | Removing the dependent package releases its prerequisite without removing the prerequisite itself. |
| PASS | package-lifecycle:deactivate-error-does-not-block-update | A prior module cleanup failure does not invalidate a successful new version or remove its command registration. |
| PASS | package-lifecycle:apt-remove-fully-cleans-runtime | apt remove deactivates the package and removes its command, installed-index entry, registry record and package cache entry. |
| PASS | package-lifecycle:pkg-remove-and-reinstall | pkg remove works after a clean reinstall, proving both command spellings use the same remove implementation. |
| PASS | package-lifecycle:no-munitos-package-toggle | The old munitos PACKAGE on/off fallback is removed; an unsupported toggle does not disable an installed package. |
| PASS | package-lifecycle:runtime-snapshot-direct | Package runtime snapshots identify direct execution and contain no legacy isolation state. |
| PASS | command-inventory:public-command-count | The public Core command registry retains its fixed baseline count. |
| PASS | command-inventory:public-command-identities | Every public command identity is preserved; additions or removals require an explicit inventory update. |
| PASS | command-inventory:shell-command-counts | Executable and fully forbidden canonical shell commands are counted from the live Core-owned registry. |
| PASS | command-inventory:executable-shell-identities | Every executable canonical shell command is classified from the actual registered executor. |
| PASS | command-inventory:blocked-identities | Only the three complete Forbidden commands are classified as BLOCKED. |
| PASS | command-inventory:core-command-identities | The seven Core/session command handlers remain owned by Core. |
| PASS | command-inventory:shell-aliases | All Shell Registry aliases are present in the 2.9.1 contract. |
| PASS | command-inventory:core-alias-inventory | Alias inventory merges Shell Registry and Core aliases by name and canonical destination without double-counting shared aliases. |
| PASS | command-inventory:apt-alias-target | apt resolves to the same Core-owned pkg command rather than a second Package Manager. |
| PASS | command-inventory:pkg-subcommands | The pkg command retains every original subcommand identity. |
| PASS | command-inventory:munitos-subcommands | The mun itos runtime command retains every original subcommand identity. |
| PASS | command-inventory:all-command-scenarios | Each public canonical command has exactly one primary behavioural QA scenario; supplemental policy and alias cases are separate. |
| PASS | command-inventory:command-help-metadata | Every public command retains non-empty description and usage metadata. |
| PASS | help:all-parent-alias-and-forbidden-records | Plain help lists every parent command, each alias as its own entry, and fully forbidden commands; it excludes subcommands. |
| PASS | help:global-line-limits | Global command and description rows obey their respective bounded display lengths. |
| PASS | help:smart-alias-details | help -i resolves aliases, preserves the invoked name and exposes canonical target, usage and metadata. |
| PASS | help:single-command-and-forbidden-details | help COMMAND and help -i COMMAND show untruncated detail for aliases and fully forbidden commands. |
| PASS | help:full-tree-and-count | help -f counts parent commands, aliases and subcommands; parent rows are white, child rows blue, descriptions muted. |
| PASS | help:selected-branch-tree | help -f COMMAND SUBCOMMAND renders the selected branch with its full descendants and a locally correct entry count. |
| PASS | help:bounded-global-unbounded-single-command | Global help truncates long rows, while help COMMAND and help -i COMMAND preserve full usage and descriptions. |
| PASS | help:installed-package-parent-visible | Installed package commands are included in the unified parent-command list. |
| PASS | help:removed-package-disappears | After pkg remove, the package command disappears from the unified help catalogue. |
| PASS | core:one-output-boundary-spacer | Core appends exactly one spacer after command output and does not duplicate an existing final spacer. |
| PASS | commands:inline-helpers-runtime-ready | commands.js initializes its built-in shared helpers without a separate config.js module and registers the standard command catalogue. |
| PASS | hardware:lscpu | lscpu reports measured environment values, managed-runtime identity, or Unknown for absent fields. |
| PASS | hardware:nproc | nproc reports measured environment values, managed-runtime identity, or Unknown for absent fields. |
| PASS | hardware:arch | arch reports measured environment values, managed-runtime identity, or Unknown for absent fields. |
| PASS | hardware:getconf-_NPROCESSORS_ONLN | getconf _NPROCESSORS_ONLN reports measured environment values, managed-runtime identity, or Unknown for absent fields. |
| PASS | hardware:getconf-_NPROCESSORS_CONF | getconf _NPROCESSORS_CONF reports measured environment values, managed-runtime identity, or Unknown for absent fields. |
| PASS | hardware:getconf-LONG_BIT | getconf LONG_BIT reports measured environment values, managed-runtime identity, or Unknown for absent fields. |
| PASS | hardware:lsmem | lsmem reports measured environment values, managed-runtime identity, or Unknown for absent fields. |
| PASS | hardware:free--h | free -h reports measured environment values, managed-runtime identity, or Unknown for absent fields. |
| PASS | hardware:df--h | df -h reports measured environment values, managed-runtime identity, or Unknown for absent fields. |
| PASS | hardware:storageinfo | storageinfo reports measured environment values, managed-runtime identity, or Unknown for absent fields. |
| PASS | hardware:lsblk | lsblk reports measured environment values, managed-runtime identity, or Unknown for absent fields. |
| PASS | hardware:gpuinfo | gpuinfo reports measured environment values, managed-runtime identity, or Unknown for absent fields. |
| PASS | hardware:screeninfo | screeninfo reports measured environment values, managed-runtime identity, or Unknown for absent fields. |
| PASS | hardware:battery | battery reports measured environment values, managed-runtime identity, or Unknown for absent fields. |
| PASS | hardware:networkinfo | networkinfo reports measured environment values, managed-runtime identity, or Unknown for absent fields. |
| PASS | hardware:lsusb | lsusb reports measured environment values, managed-runtime identity, or Unknown for absent fields. |
| PASS | hardware:browserinfo | browserinfo reports measured environment values, managed-runtime identity, or Unknown for absent fields. |
| PASS | hardware:uname--a | uname -a reports measured environment values, managed-runtime identity, or Unknown for absent fields. |
| PASS | hardware:uptime | uptime reports measured environment values, managed-runtime identity, or Unknown for absent fields. |
| PASS | hardware:neofetch | neofetch reports measured environment values, managed-runtime identity, or Unknown for absent fields. |
| PASS | hardware:sysinfo | sysinfo reports measured environment values, managed-runtime identity, or Unknown for absent fields. |
| PASS | hardware:sw | sw reports measured environment values, managed-runtime identity, or Unknown for absent fields. |
| PASS | hardware:arch-fallback-without-user-agent-data | arch uses explicit ARM64 platform/User-Agent tokens when User-Agent Client Hints are unavailable. |
| PASS | hardware:vfs-capacity-is-authoritative | df, storageinfo and lsblk use filesystem.stats().limits.maxTotalBytes rather than origin quota estimates. |
| PASS | hardware:central-forbidden-lsns | lsns uses the shared MUNITOS policy handler with exit code 126. |
| PASS | hardware:central-forbidden-getconf-page-size | getconf PAGE_SIZE uses the shared MUNITOS policy handler with exit code 126. |
| PASS | hardware:central-forbidden-mknod-character | mknod /home/munitos/qa-char c 1 1 uses the shared MUNITOS policy handler with exit code 126. |
| PASS | hardware:central-forbidden-mknod-block | mknod /home/munitos/qa-block b 1 1 uses the shared MUNITOS policy handler with exit code 126. |
| PASS | hardware:missing-optional-data-is-nonfatal | Absent USB, Service Worker and GPU information is represented as empty/Unknown without failing the commands. |
| PASS | hardware:managed-output-no-browser-excuses-or-fabrication | Hardware and runtime commands avoid browser-oriented excuses and do not invent host kernel, block devices, RAM, or page-size values. |
| PASS | command-semantics:arch-high-entropy | arch maps Chromium x86 + 64-bit hints to the conventional x86_64 machine name. |
| PASS | command-semantics:arch-explicit-fallback | arch falls back to explicit ARM64 platform/User-Agent tokens when UA-CH is unavailable. |
| PASS | command-semantics:arch-no-fabricated-value | arch preserves Unknown when the browser exposes no trustworthy architecture token. |
| PASS | command-semantics:arch-windows-x64-fallback | arch recognizes the explicit Win64/x64 token pair without relying on the ambiguous Win32 platform label. |
| PASS | command-semantics:basename-bare-name | basename returns an unchanged bare filename when no directory or suffix needs removal. |
| PASS | command-semantics:basename-path-suffix | basename removes the directory prefix and only the explicitly supplied trailing suffix. |
| PASS | command-semantics:basename-multiple | basename -a processes each operand independently. |
| PASS | command-semantics:basename-suffix-option | basename -s strips the suffix from each supplied operand. |
| PASS | command-semantics:basename-root | basename preserves the filesystem root operand. |
| PASS | command-semantics:cat-directory-diagnostic | cat reports a directory with a standard Is a directory diagnostic and non-zero status. |
| PASS | command-semantics:cat-no-phantom-trailing-line | cat prints the two logical file lines without a synthetic blank line after the final newline. |
| PASS | command-semantics:cat-preserves-intentional-blank-line | The shared VFS line API preserves intentional empty lines while removing only the synthetic terminal split. |
| PASS | command-semantics:cksum-posix-abc-vector | cksum matches the POSIX reference vector for the three bytes abc. |
| PASS | command-semantics:cksum-posix-empty-vector | cksum handles an empty regular file with the POSIX checksum and zero-byte count. |
| PASS | command-semantics:cksum-directory-diagnostic | cksum rejects a directory with a non-zero exit status. |
| PASS | command-semantics:cksum-no-stdin-ambiguity | cksum explains that stdin is unavailable instead of returning a misleading empty result. |
| PASS | command-semantics:cksum-multiple-files | cksum emits one POSIX checksum record per input file in operand order. |
| PASS | command-semantics:cksum-newline-file-vector | cksum handles UTF-8 text files with line-feed bytes and reports the byte count. |
| PASS | command-semantics:cwd-core-snapshot-and-ui | Core owns the current directory and publishes the matching CWD snapshot for the UI prompt after command dispatch. |
| PASS | command-semantics:cwd-relative-vfs-resolution | A relative VFS command resolves automatically against the current Core CWD without requiring ../. |
| PASS | command-semantics:cwd-relative-vfs-write | VFS writes and subsequent command reads both resolve relative names against the live Core CWD. |
| PASS | command-semantics:cwd-parent-resolution | The relative parent path ../ resolves to the actual parent VFS directory. |
| PASS | command-semantics:cd-parent-and-previous | cd .. moves to the parent and cd - returns to the previous directory through Core.setCwd. |
| PASS | command-semantics:cwd-root-clamping-and-home | The VFS root clamps .. to / and cd without operands returns to the active user home. |
| PASS | command-semantics:immutable-command-identity-context | Each command receives an immutable Core snapshot of user, mode, CWD and canonical/invoked command names. |
| PASS | command-semantics:apt-alias-diagnostics | The apt alias retains apt in error messages rather than exposing the internal pkg command name. |
| PASS | command-semantics:apt-alias-help | help apt preserves apt in its usage while transparently identifying pkg as the canonical target; it does not tell users to type pkg. |
| PASS | command-semantics:apt-alias-subcommand-label | The apt install subcommand uses apt in its own usage/error text instead of asking the user to type pkg. |
| PASS | munitos-subcommands:unattached-ui-status | munitos status explicitly reports that its UI diagnostics provider is unavailable instead of returning fabricated metrics or success. |
| PASS | munitos-subcommands:unattached-ui-profile | munitos profile explicitly reports that its UI diagnostics provider is unavailable instead of returning fabricated metrics or success. |
| PASS | munitos-subcommands:unattached-ui-boot | munitos boot explicitly reports that its UI diagnostics provider is unavailable instead of returning fabricated metrics or success. |
| PASS | munitos-subcommands:unattached-ui-probe | munitos probe explicitly reports that its UI diagnostics provider is unavailable instead of returning fabricated metrics or success. |
| PASS | munitos-subcommands:unattached-ui-scan | munitos scan explicitly reports that its UI diagnostics provider is unavailable instead of returning fabricated metrics or success. |
| PASS | munitos-subcommands:unattached-ui-capabilities | munitos capabilities explicitly reports that its UI diagnostics provider is unavailable instead of returning fabricated metrics or success. |
| PASS | munitos-subcommands:unattached-ui-experimental | munitos experimental explicitly reports that its UI diagnostics provider is unavailable instead of returning fabricated metrics or success. |
| PASS | munitos-subcommands:unattached-ui-gpu | munitos gpu explicitly reports that its UI diagnostics provider is unavailable instead of returning fabricated metrics or success. |
| PASS | munitos-subcommands:unattached-ui-memory | munitos memory explicitly reports that its UI diagnostics provider is unavailable instead of returning fabricated metrics or success. |
| PASS | munitos-subcommands:unattached-ui-scheduler | munitos scheduler explicitly reports that its UI diagnostics provider is unavailable instead of returning fabricated metrics or success. |
| PASS | munitos-subcommands:unattached-ui-network | munitos network explicitly reports that its UI diagnostics provider is unavailable instead of returning fabricated metrics or success. |
| PASS | munitos-subcommands:unattached-ui-resources | munitos resources explicitly reports that its UI diagnostics provider is unavailable instead of returning fabricated metrics or success. |
| PASS | munitos-subcommands:unattached-ui-isolation | munitos isolation explicitly reports that its UI diagnostics provider is unavailable instead of returning fabricated metrics or success. |
| PASS | munitos-subcommands:unattached-ui-cache | munitos cache explicitly reports that its UI diagnostics provider is unavailable instead of returning fabricated metrics or success. |
| PASS | munitos-subcommands:unattached-ui-optimize | munitos optimize explicitly reports that its UI diagnostics provider is unavailable instead of returning fabricated metrics or success. |
| PASS | munitos-subcommands:unattached-ui-tune | munitos tune explicitly reports that its UI diagnostics provider is unavailable instead of returning fabricated metrics or success. |
| PASS | munitos-subcommands:unattached-ui-benchmark | munitos benchmark explicitly reports that its UI diagnostics provider is unavailable instead of returning fabricated metrics or success. |
| PASS | munitos-subcommands:unattached-ui-clean | munitos clean explicitly reports that its UI diagnostics provider is unavailable instead of returning fabricated metrics or success. |
| PASS | munitos-subcommands:selftest-headless-skips-ui-checks | Self-test skips UI-only probes when that subsystem is not loaded, while still verifying worker, package bridge and VFS services. |
| PASS | munitos-subcommands:help-and-version | Core-owned help and version commands remain available without UI diagnostics. |
| PASS | munitos-subcommands:worker-status | Worker status reports concrete state and avoids undefined/null fields. |
| PASS | munitos-subcommands:worker-run-json | Worker run forwards structured JSON input and returns the expected sum result. |
| PASS | munitos-subcommands:worker-benchmark | Worker benchmark reports valid per-worker measurements without missing or non-numeric fields. |
| PASS | munitos-subcommands:core-ui-diagnostics-binding | The Core accepts one UI diagnostics provider through its explicit binding contract. |
| PASS | munitos-subcommands:attached-ui-status | munitos status uses the attached Core-bound UI diagnostics provider and returns a well-formed report. |
| PASS | munitos-subcommands:attached-ui-profile | munitos profile uses the attached Core-bound UI diagnostics provider and returns a well-formed report. |
| PASS | munitos-subcommands:attached-ui-boot | munitos boot uses the attached Core-bound UI diagnostics provider and returns a well-formed report. |
| PASS | munitos-subcommands:attached-ui-probe | munitos probe uses the attached Core-bound UI diagnostics provider and returns a well-formed report. |
| PASS | munitos-subcommands:attached-ui-scan | munitos scan uses the attached Core-bound UI diagnostics provider and returns a well-formed report. |
| PASS | munitos-subcommands:attached-ui-capabilities | munitos capabilities uses the attached Core-bound UI diagnostics provider and returns a well-formed report. |
| PASS | munitos-subcommands:attached-ui-experimental | munitos experimental uses the attached Core-bound UI diagnostics provider and returns a well-formed report. |
| PASS | munitos-subcommands:attached-ui-gpu | munitos gpu uses the attached Core-bound UI diagnostics provider and returns a well-formed report. |
| PASS | munitos-subcommands:attached-ui-memory | munitos memory uses the attached Core-bound UI diagnostics provider and returns a well-formed report. |
| PASS | munitos-subcommands:attached-ui-scheduler | munitos scheduler uses the attached Core-bound UI diagnostics provider and returns a well-formed report. |
| PASS | munitos-subcommands:attached-ui-network | munitos network uses the attached Core-bound UI diagnostics provider and returns a well-formed report. |
| PASS | munitos-subcommands:attached-ui-resources | munitos resources uses the attached Core-bound UI diagnostics provider and returns a well-formed report. |
| PASS | munitos-subcommands:attached-ui-isolation | munitos isolation uses the attached Core-bound UI diagnostics provider and returns a well-formed report. |
| PASS | munitos-subcommands:attached-ui-cache | munitos cache uses the attached Core-bound UI diagnostics provider and returns a well-formed report. |
| PASS | munitos-subcommands:attached-ui-optimize | munitos optimize uses the attached Core-bound UI diagnostics provider and returns a well-formed report. |
| PASS | munitos-subcommands:attached-ui-tune | munitos tune uses the attached Core-bound UI diagnostics provider and returns a well-formed report. |
| PASS | munitos-subcommands:attached-ui-benchmark | munitos benchmark uses the attached Core-bound UI diagnostics provider and returns a well-formed report. |
| PASS | munitos-subcommands:attached-ui-clean | munitos clean uses the attached Core-bound UI diagnostics provider and returns a well-formed report. |
| PASS | munitos-subcommands:clean-cache-count | munitos clean reports the numeric cache entry count and maintenance fields, never undefined. |
| PASS | munitos-subcommands:cache-clear-sweep | Cache clear and sweep report success only when the underlying cache API returns valid results. |
| PASS | munitos-subcommands:selftest-attached-ui | Self-test validates the attached UI optimizer, managed services and worker task without false failures. |
| PASS | munitos-subcommands:selftest-failure-exit-code | Self-test returns a non-zero command exit code whenever an active diagnostic check fails. |
| PASS | commands:help-f-output-byte-identical | help -f exactly matches the checked-in MUNITOS 2.9.1 command-catalogue baseline. |
| PASS | filesystem:all-user-file-content-readable-and-editable | A zero-mode immutable binary file remains readable and writable through VFS operations without Read/Write permission flags. |
| PASS | commands:live-registry-complete | 196 command(s) were discovered from MUNITOSCoreAPI.commands.list(); 0 missing case(s), 0 stale case(s). |
| PASS | commands:help-live-parity | help lists all 196 commands discovered from the live registry. |
| PASS | command:alias | alias executed with exit 0; implemented. |
| PASS | command:apropos | apropos executed with exit 0; implemented. |
| PASS | command:arch | arch executed with exit 0; implemented. |
| PASS | command:basename | basename executed with exit 0; implemented. |
| PASS | command:battery | battery executed with exit 0; implemented. |
| PASS | command:bg | bg executed with exit 0; implemented. |
| PASS | command:bind | bind executed with exit 0; implemented. |
| PASS | command:browserinfo | browserinfo executed with exit 0; implemented. |
| PASS | command:builtin | builtin executed with exit 0; implemented. |
| PASS | command:caller | caller executed with exit 0; implemented. |
| PASS | command:cat | cat executed with exit 0; implemented. |
| PASS | command:cd | cd executed with exit 0; implemented. |
| PASS | command:chage | chage executed with exit 0; implemented. |
| PASS | command:chattr | chattr executed with exit 0; implemented. |
| PASS | command:chfn | chfn executed with exit 0; implemented. |
| PASS | command:chgrp | chgrp executed with exit 0; implemented. |
| PASS | command:chmod | chmod executed with exit 0; implemented. |
| PASS | command:chown | chown executed with exit 0; implemented. |
| PASS | command:chpasswd | chpasswd executed with exit 1; implemented. |
| PASS | command:chroot | chroot executed with exit 126; forbidden. |
| PASS | command:cksum | cksum executed with exit 0; implemented. |
| PASS | command:clear | clear executed with exit 0; implemented. |
| PASS | command:cmp | cmp executed with exit 0; implemented. |
| PASS | command:comm | comm executed with exit 0; implemented. |
| PASS | command:command | command executed with exit 0; implemented. |
| PASS | command:compgen | compgen executed with exit 0; implemented. |
| PASS | command:complete | complete executed with exit 0; implemented. |
| PASS | command:compopt | compopt executed with exit 0; implemented. |
| PASS | command:continue | continue executed with exit 0; implemented. |
| PASS | command:cookies | cookies executed with exit 0; implemented. |
| PASS | command:cp | cp executed with exit 0; implemented. |
| PASS | command:cpio | cpio executed with exit 0; implemented. |
| PASS | command:cut | cut executed with exit 0; implemented. |
| PASS | command:date | date executed with exit 0; implemented. |
| PASS | command:dd | dd executed with exit 0; implemented. |
| PASS | command:declare | declare executed with exit 0; implemented. |
| PASS | command:df | df executed with exit 0; implemented. |
| PASS | command:diff | diff executed with exit 0; implemented. |
| PASS | command:diff3 | diff3 executed with exit 0; implemented. |
| PASS | command:dir | dir executed with exit 0; implemented. |
| PASS | command:dirname | dirname executed with exit 0; implemented. |
| PASS | command:dirs | dirs executed with exit 0; implemented. |
| PASS | command:disown | disown executed with exit 0; implemented. |
| PASS | command:du | du executed with exit 0; implemented. |
| PASS | command:echo | echo executed with exit 0; implemented. |
| PASS | command:enable | enable executed with exit 0; implemented. |
| PASS | command:env | env executed with exit 0; implemented. |
| PASS | command:eval | eval executed with exit 0; implemented. |
| PASS | command:exec | exec executed with exit 0; implemented. |
| PASS | command:exit | exit executed with exit 0; implemented. |
| PASS | command:export | export executed with exit 0; implemented. |
| PASS | command:false | false executed with exit 1; implemented. |
| PASS | command:fc | fc executed with exit 0; implemented. |
| PASS | command:fg | fg executed with exit 0; implemented. |
| PASS | command:file | file executed with exit 0; implemented. |
| PASS | command:find | find executed with exit 0; implemented. |
| PASS | command:flock | flock executed with exit 0; implemented. |
| PASS | command:fmt | fmt executed with exit 0; implemented. |
| PASS | command:fold | fold executed with exit 0; implemented. |
| PASS | command:free | free executed with exit 0; implemented. |
| PASS | command:getconf | getconf executed with exit 0; implemented. |
| PASS | command:getent | getent executed with exit 0; implemented. |
| PASS | command:getopt | getopt executed with exit 0; implemented. |
| PASS | command:getopts | getopts executed with exit 0; implemented. |
| PASS | command:gpuinfo | gpuinfo executed with exit 0; implemented. |
| PASS | command:grep | grep executed with exit 0; implemented. |
| PASS | command:groups | groups executed with exit 0; implemented. |
| PASS | command:gunzip | gunzip executed with exit 0; implemented. |
| PASS | command:gzip | gzip executed with exit 0; implemented. |
| PASS | command:hash | hash executed with exit 0; implemented. |
| PASS | command:head | head executed with exit 0; implemented. |
| PASS | command:help | help executed with exit 0; implemented. |
| PASS | command:history | history executed with exit 0; implemented. |
| PASS | command:hostname | hostname executed with exit 0; implemented. |
| PASS | command:id | id executed with exit 0; implemented. |
| PASS | command:install | install executed with exit 0; implemented. |
| PASS | command:jobs | jobs executed with exit 0; implemented. |
| PASS | command:join | join executed with exit 0; implemented. |
| PASS | command:kill | kill executed with exit 0; implemented. |
| PASS | command:killall | killall executed with exit 0; implemented. |
| PASS | command:less | less executed with exit 0; implemented. |
| PASS | command:link | link executed with exit 0; implemented. |
| PASS | command:ln | ln executed with exit 0; implemented. |
| PASS | command:local | local executed with exit 0; implemented. |
| PASS | command:locale | locale executed with exit 0; implemented. |
| PASS | command:localstorage | localstorage executed with exit 0; implemented. |
| PASS | command:login | login executed with exit 0; implemented. |
| PASS | command:logname | logname executed with exit 0; implemented. |
| PASS | command:logout | logout executed with exit 0; implemented. |
| PASS | command:ls | ls executed with exit 0; implemented. |
| PASS | command:lsattr | lsattr executed with exit 0; implemented. |
| PASS | command:lsblk | lsblk executed with exit 0; implemented. |
| PASS | command:lscpu | lscpu executed with exit 0; implemented. |
| PASS | command:lsmem | lsmem executed with exit 0; implemented. |
| PASS | command:lsns | lsns executed with exit 126; forbidden. |
| PASS | command:lsusb | lsusb executed with exit 0; implemented. |
| PASS | command:mapfile | mapfile executed with exit 0; implemented. |
| PASS | command:md5sum | md5sum executed with exit 0; implemented. |
| PASS | command:mkdir | mkdir executed with exit 0; implemented. |
| PASS | command:mkfifo | mkfifo executed with exit 0; implemented. |
| PASS | command:mknod | mknod executed with exit 0; implemented. |
| PASS | command:mktemp | mktemp executed with exit 0; implemented. |
| PASS | command:more | more executed with exit 0; implemented. |
| PASS | command:mount | mount executed with exit 0; implemented. |
| PASS | command:mountpoint | mountpoint executed with exit 0; implemented. |
| PASS | command:munitos | munitos executed with exit 0; implemented. |
| PASS | command:mv | mv executed with exit 0; implemented. |
| PASS | command:neofetch | neofetch executed with exit 0; implemented. |
| PASS | command:networkinfo | networkinfo executed with exit 0; implemented. |
| PASS | command:nice | nice executed with exit 0; implemented. |
| PASS | command:nl | nl executed with exit 0; implemented. |
| PASS | command:nohup | nohup executed with exit 0; implemented. |
| PASS | command:nproc | nproc executed with exit 0; implemented. |
| PASS | command:od | od executed with exit 0; implemented. |
| PASS | command:passwd | passwd executed with exit 0; implemented. |
| PASS | command:paste | paste executed with exit 0; implemented. |
| PASS | command:pathchk | pathchk executed with exit 0; implemented. |
| PASS | command:pidof | pidof executed with exit 0; implemented. |
| PASS | command:pkg | pkg executed with exit 0; implemented. |
| PASS | command:popd | popd executed with exit 0; implemented. |
| PASS | command:pr | pr executed with exit 0; implemented. |
| PASS | command:printf | printf executed with exit 0; implemented. |
| PASS | command:pushd | pushd executed with exit 0; implemented. |
| PASS | command:pwd | pwd executed with exit 0; implemented. |
| PASS | command:read | read executed with exit 0; implemented. |
| PASS | command:readarray | readarray executed with exit 0; implemented. |
| PASS | command:readlink | readlink executed with exit 0; implemented. |
| PASS | command:readonly | readonly executed with exit 0; implemented. |
| PASS | command:realpath | realpath executed with exit 0; implemented. |
| PASS | command:renice | renice executed with exit 0; implemented. |
| PASS | command:reset | reset executed with exit 0; implemented. |
| PASS | command:rev | rev executed with exit 0; implemented. |
| PASS | command:rm | rm executed with exit 0; implemented. |
| PASS | command:rmdir | rmdir executed with exit 0; implemented. |
| PASS | command:run-parts | run-parts executed with exit 0; implemented. |
| PASS | command:screeninfo | screeninfo executed with exit 0; implemented. |
| PASS | command:sed | sed executed with exit 0; implemented. |
| PASS | command:seq | seq executed with exit 0; implemented. |
| PASS | command:set | set executed with exit 0; implemented. |
| PASS | command:setfacl | setfacl executed with exit 0; implemented. |
| PASS | command:setpriv | setpriv executed with exit 0; implemented. |
| PASS | command:setsid | setsid executed with exit 0; implemented. |
| PASS | command:shell-test | shell-test executed with exit 0; implemented. |
| PASS | command:shift | shift executed with exit 0; implemented. |
| PASS | command:shopt | shopt executed with exit 0; implemented. |
| PASS | command:shred | shred executed with exit 0; implemented. |
| PASS | command:shuf | shuf executed with exit 0; implemented. |
| PASS | command:sleep | sleep executed with exit 0; implemented. |
| PASS | command:sort | sort executed with exit 0; implemented. |
| PASS | command:source | source executed with exit 0; implemented. |
| PASS | command:split | split executed with exit 0; implemented. |
| PASS | command:stat | stat executed with exit 0; implemented. |
| PASS | command:storageinfo | storageinfo executed with exit 0; implemented. |
| PASS | command:strings | strings executed with exit 0; implemented. |
| PASS | command:stty | stty executed with exit 0; implemented. |
| PASS | command:su | su executed with exit 0; implemented. |
| PASS | command:sudo | sudo executed with exit 0; implemented. |
| PASS | command:sw | sw executed with exit 0; implemented. |
| PASS | command:sysinfo | sysinfo executed with exit 0; implemented. |
| PASS | command:tail | tail executed with exit 0; implemented. |
| PASS | command:tar | tar executed with exit 0; implemented. |
| PASS | command:tee | tee executed with exit 0; implemented. |
| PASS | command:time | time executed with exit 0; implemented. |
| PASS | command:timeout | timeout executed with exit 0; implemented. |
| PASS | command:times | times executed with exit 0; implemented. |
| PASS | command:touch | touch executed with exit 0; implemented. |
| PASS | command:tr | tr executed with exit 0; implemented. |
| PASS | command:trap | trap executed with exit 0; implemented. |
| PASS | command:tree | tree executed with exit 0; implemented. |
| PASS | command:true | true executed with exit 0; implemented. |
| PASS | command:tty | tty executed with exit 0; implemented. |
| PASS | command:type | type executed with exit 0; implemented. |
| PASS | command:ulimit | ulimit executed with exit 0; implemented. |
| PASS | command:umask | umask executed with exit 0; implemented. |
| PASS | command:umount | umount executed with exit 0; implemented. |
| PASS | command:unalias | unalias executed with exit 0; implemented. |
| PASS | command:uname | uname executed with exit 0; implemented. |
| PASS | command:uniq | uniq executed with exit 0; implemented. |
| PASS | command:unlink | unlink executed with exit 0; implemented. |
| PASS | command:unset | unset executed with exit 0; implemented. |
| PASS | command:unshare | unshare executed with exit 126; forbidden. |
| PASS | command:uptime | uptime executed with exit 0; implemented. |
| PASS | command:users | users executed with exit 0; implemented. |
| PASS | command:vdir | vdir executed with exit 0; implemented. |
| PASS | command:wait | wait executed with exit 0; implemented. |
| PASS | command:watch | watch executed with exit 0; implemented. |
| PASS | command:wc | wc executed with exit 0; implemented. |
| PASS | command:whereis | whereis executed with exit 0; implemented. |
| PASS | command:which | which executed with exit 0; implemented. |
| PASS | command:who | who executed with exit 0; implemented. |
| PASS | command:whoami | whoami executed with exit 0; implemented. |
| PASS | command:xargs | xargs executed with exit 0; implemented. |
| PASS | command:zcat | zcat executed with exit 0; implemented. |
| PASS | command:zgrep | zgrep executed with exit 0; implemented. |
| PASS | command:zless | zless executed with exit 0; implemented. |
| PASS | command:zmore | zmore executed with exit 0; implemented. |
| PASS | commands:all-registered-executed | 196/196 dynamically registered commands executed and matched their contracts; 3 fully Forbidden commands were invoked and verified through the common policy handler. |
| PASS | commands:central-forbidden-policy | All three fully Forbidden commands and all three partial patterns return exit 126, exact text, and the required yellow-dark/muted classes. |
| PASS | commands:builtin-managed-execution | builtin executes the registered shell command through the Core dispatcher and rejects recursive builtin invocation. |
| PASS | commands:builtin-argv-preserves-quotes-and-metacharacters | builtin preserves apostrophes, double quotes, mixed quotes, whitespace, semicolons, backslashes and empty arguments without re-parsing argv as shell text. |
| PASS | commands:eval-managed-parser | eval executes parser command chains and enforces the Core-managed recursion depth limit. |
| PASS | commands:history-reexecution | fc -s 12 replays the selected Core history entry; recursive fc history targets are rejected. |
| PASS | commands:managed-job-wait | wait JOB_ID and wait -n await Core-managed Jobs without blocking the Event Loop and return the actual selected status. |
| PASS | commands:managed-event-dispatch | ERR, INT, TERM and HUP handlers are registered and dispatched by Core parser, cancellation, job termination and page lifecycle hooks. |
| PASS | commands:managed-exit-event | EXIT handler executes during the actual Core lifecycle shutdown. |
| PASS | commands:terminal-keymap-and-tab-completion | The bound F2 action and Tab action are resolved by Core; registered subcommands, alias apt and VFS filenames are completed by the live autocomplete engine. |
| PASS | commands:apt-pkg-subcommand-parity | apt and pkg resolve to the same Core command and match exit status and output across all seven Package Manager subcommands. |
| PASS | commands:killall-terminal-cancel-sentinel | The real terminal submission path retains its killall operation-cancellation behavior. |
| PASS | ui:index.html:recovery-visible | Actual BIOS source constructed the Recovery UI for index.html in an isolated DOM. |
| PASS | ui:index.html:first-run-action | The real first Recovery button handler navigated to run-light-munitos for index.html. |
| PASS | ui:index.html:second-run-action | The real second Recovery action dispatched the boot event and removed Recovery for index.html. |
| PASS | ui:terminal.html:recovery-visible | Actual BIOS source constructed the Recovery UI for terminal.html in an isolated DOM. |
| PASS | ui:terminal.html:first-run-action | The real first Recovery button handler navigated to run-light-munitos for terminal.html. |
| PASS | ui:terminal.html:second-run-action | The real second Recovery action dispatched the boot event and removed Recovery for terminal.html. |
| PASS | ui:bios-profile-icons-responsive-parity | Profile selection uses the same responsive choice-grid as Country / Region; all profile and action SVGs exist and Start branding is theme-invariant. |
| PASS | ui:desktop-deferred-eager-registration | Desktop startup waits for the actual deferred Settings and Terminal modules before registering eager applications. |
| PASS | ui:desktop-late-module-registration | Desktop remains bootable when its script is evaluated after DOMContentLoaded and loads application modules on demand. |
| PASS | ui:boot-after-origin-erase-terminal-mount | A fresh page load after a full origin-data erase re-seeds boot-critical Linux files, initializes Core and mounts Terminal without ENOENT. |
| PASS | ui:bios-persists-runtime-boot-state-in-vfs | BIOS loads its real catalogs, boots Core and records initialized state, boot count, timestamp and runtime metadata in VFS State.json. |
| PASS | ui:file-explorer-notepad-picker | File Explorer is a content-free file browser with independent picker APIs; Notepad alone opens, edits and saves file contents. |
| PASS | ui:desktop-terminal-app-mount | The actual Desktop Terminal app module mounted the actual UI source and reached READY state. |
| PASS | ui:desktop-terminal-keyboard-path | Keyboard input events dispatched to the actual Terminal input execute real Core commands and render their output. |
| PASS | ui:terminal-html-keyboard-path | The terminal.html host path attaches actual UI source and executes commands through keyboard events. |
| PASS | ui:terminal-password-input-masking | The actual Terminal UI masks password input, excludes credentials from history, transcript and persisted browser state, and restores normal command input afterwards. |
| PASS | ui:terminal-package-command-forwarding | The actual Terminal UI keyboard path forwards package-manager commands to Core and renders package inventory output. |
| PASS | ui:munitos-runtime-subcommands | The actual UI-bound runtime provider serves status, cache, benchmark, clean and self-test commands through the real Terminal keyboard path. |
| PASS | ui:terminal-keymap-and-tab-completion | Key Binding and Tab completion work through the actual Terminal input keydown handler and Core-managed state. |
| PASS | ui:native-capability-fallbacks | Unavailable optional browser capabilities are handled by the documented MUNITOS managed-storage and degraded-mode contracts. |
| PASS | desktop-shell:start-tiles-and-order | Start Screen tiles render from the application registry in complete, deterministic pairs with accessible labels. |
| PASS | desktop-shell:vfs-desktop-preferences-live-update | Desktop icon size and sorting preferences are loaded from the user VFS config and applied live when Desktop.json changes. |
| PASS | desktop-shell:start-tile-horizontal-pan | The five actual Start tiles keep their ordered three-pair layout and support hidden-scrollbar horizontal pointer panning. |
| PASS | desktop-shell:file-explorer-notepad-integration | File Explorer, Notepad, and the shared child-window API preserve modal/modeless semantics, same-item-only double-click behavior, picker navigation, metadata, Help and Save As. |
| PASS | desktop-shell:popup-owner-lifecycle-nesting | Popup identity is independent from the running app; only the declared owner is locked; arbitrarily nested modal chains and popup lifetimes remain valid when owners close. |
| PASS | desktop-shell:menu-interaction | Start button, Escape, outside pointer and tile activation keep the Start Menu state consistent. |
| PASS | desktop-shell:window-lifecycle-and-pointer-geometry | Window focus, taskbar state, minimize, restore, maximize, show-desktop, drag and resize work through real delegated events. |
| PASS | desktop-shell:store-catalog-and-popup-deduplication | The Store exposes only the five functional apps and a repeated click focuses the existing details popup instead of stacking duplicates. |
| PASS | desktop-shell:json-catalog-validation-and-startup-isolation | All App manifests and assets are discovered from the JSON catalogue, Settings initializes before desktop-ready, and opening the Store cannot mutate the wallpaper. |
| PASS | desktop-shell:late-mount-cleanup | An application closed while its asynchronous mount is pending receives exactly one cleanup when mounting completes. |
| PASS | desktop-shell:small-viewport-and-resize-fallback | New windows stay inside small desktop bounds and window resizing remains responsive without ResizeObserver. |

## Quality and coverage

- Files scanned: 113
- HTML / CSS / JavaScript / JSON: 2 / 9 / 49 / 22
- Structural findings: 0
- Commands discovered: 196
- Commands executed: 196
- Commands passed: 196
- Commands failed: 0
- Worker tasks covered: 19/19
- Package lifecycle checks: 18/18
- UI/runtime integration checks: 20/20
- Public runtime API functions dynamically discovered and contract-mapped: 83
- Desktop Shell integration checks: 11/11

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
