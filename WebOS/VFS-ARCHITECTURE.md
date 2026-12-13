# MUNITOS VFS Architecture (Schema 7)

## Purpose

The VFS manifest is the canonical, versioned description of the initial MUNITOS filesystem tree. Its directory hierarchy is static and nested. Runtime variables may affect node values, but they must never create or replace structural keys in the manifest.

The runtime filesystem is browser-managed storage. IndexedDB is the preferred snapshot backend; a LocalStorage fallback is retained for environments where IndexedDB is unavailable. This does not create native NTFS/ext4 files on the host operating system.

## Manifest contract

Source: `assets/js/system/vfs.json`.

Top-level fields:

- `schema`: integer `7`.
- `format`: `MUNITOS.FS.Tree`.
- `version`: MUNITOS release version.
- `root`: the nested directory node for `/`.
- `variables`: a fixed map of named runtime providers.

A directory stores its children as a `children` array. The manifest is not a flat `entries` list. Directory names and placement are fixed by the tree. Each sibling directory has unique child names after variable resolution.

Supported node types:

- `directory`: has `children`.
- `file`: text or base64 content stored in the manifest.
- `symlink`: a `target` value resolved by the filesystem engine.
- `dynamic`: a provider-backed virtual file whose content is generated from a runtime/browser provider.
- `fifo`: metadata-only FIFO node for compatibility with shell layouts.

## Runtime variables

The declared providers currently include hostname, username, primary username, home path, locale, version and UID.

Dynamic expressions are allowed only as values of these node properties:

- `name`: a runtime value may supply a file or directory name.
- `content`: a runtime value may supply file contents.
- `target`: a runtime value may supply a symbolic-link target.

Supported forms:

```json
{ "$ref": "system.hostname" }
```

```json
{ "$template": "/home/{{system.primaryUsername}}/Desktop" }
```

The expression object must contain exactly one supported key. Every referenced variable must be declared in `variables`. Expressions are not permitted in `type`, `children`, `origin`, `protected`, permissions, ownership, or other structural/metadata properties. Runtime interpolation changes a node's value, not the fixed hierarchy of the manifest.

## Persistence and migration

The manifest seeds the first filesystem tree. After initialization, the current tree is serialized as a versioned snapshot and persisted through the storage engine. Existing schemas 4, 5 and 6 are accepted for migration to schema 7. Missing system seed nodes are restored without replacing existing user files and directories.

IndexedDB is the preferred persistence backend. LocalStorage fallback remains for browsers where IndexedDB is not available. Some explicit browser-storage inspection/provider files intentionally expose browser storage as virtual files; they are not the canonical store for ordinary MUNITOS settings.

The following system/user state is backed by VFS files, including:

- account databases under `/etc`;
- system and BIOS state under `/etc/munitos` and `/var/lib/munitos/system`;
- application and package registries under `/var/lib/munitos`;
- user preferences, Desktop, Terminal and File Explorer configuration under each user's home directory;
- application descriptors, launcher metadata and icons under `/opt/munitos/apps` and `/usr/share/munitos`.

Legacy browser-storage keys may be read once during migration. The old value is removed only after a successful import. Transitional LocalStorage/SessionStorage use may remain for browser-origin compatibility, boot/restart handoff, explicit storage-inspection commands and legacy package compatibility.

## Access and deletion policy

Normal VFS operations are not gated by POSIX owner, group, mode or ACL metadata. Read, write, list, create, copy, archive, metadata operations, snapshot and restore are not blocked by account ownership or login state; the VFS itself does not apply an authentication gate to ordinary filesystem operations.

Destructive path operations enforce seeded-node protection:

- manifest-seeded system and built-in nodes are marked `protected: true`;
- newly created user nodes are marked `origin: "user"` and `protected: false`;
- deletion, move or rename of a protected node is rejected;
- deleting a directory is rejected when it contains any protected descendant;
- user-created files/directories can be deleted normally.

This policy protects against deletion, not content corruption. Since writes are intentionally unrestricted, a user can edit a protected system file. A snapshot/backup and recovery path is therefore important. Browser storage quotas and filesystem capacity limits remain in place; these are resource-safety limits, not user access restrictions.

## Linux and Windows path compatibility

POSIX paths are canonical inside the VFS. Windows drive paths are adapted at the path boundary. For example, `C:\\Users\\name\\Desktop` resolves to `/mnt/c/Users/name/Desktop`.

Windows profile folders are symbolic aliases to the canonical Linux home folders. This avoids separate, conflicting copies of Desktop/Documents/Downloads/Pictures data. POSIX filenames retain POSIX naming rules; Windows reserved names and characters are validated only when a path is addressed through a Windows volume.

## Desktop applications and executable descriptors

Desktop shortcuts are actual `.desktop` files stored in the user's VFS Desktop directory. The Desktop shell reads those files, resolves their application IDs through the trusted application registry and loads icon assets from VFS.

MUNITOS `.exe` files are virtual launcher descriptors, not native Windows PE binaries. A descriptor identifies a registered MUNITOS application and optional icon/metadata. The launcher resolves the application ID through the trusted application registry. It does not evaluate arbitrary file contents with `eval` or `Function`, and the browser cannot execute native Windows binaries.

Application code remains within the trusted built-in application/runtime loading path. Merely placing JavaScript in VFS does not make it an executable application.

## File Explorer behavior

File Explorer reads the same VFS tree and metadata as the Desktop. It supports the registered virtual executable descriptors, `.desktop` entries, file MIME/extension associations, custom image icons and persisted Open With defaults. The default application association is configuration stored in the user's VFS File Explorer settings.

Binary file reads use the VFS byte APIs; text `read()` is not used as a substitute for reading PNG/ICO/WebP assets.

## Important boundaries

- This is a virtual filesystem inside a browser origin, not a native host filesystem.
- Browser persistence can be cleared or quota-limited by the browser or user.
- Client-side account data and password hashes are not secret from the owner of the browser profile. Real multi-user security requires a trusted backend.
- Direct package execution is not a secure sandbox. Only trusted packages should run until an actual Worker/sandboxed-iframe capability boundary is implemented.
- No active systemd daemon is implied by example unit files; the browser runtime has its own lifecycle.
