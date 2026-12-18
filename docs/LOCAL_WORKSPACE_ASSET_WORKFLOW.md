# Local Workspace asset workflow

> **Status:** Partial implementation. Local file references and versioned Workspace data backup/restore are implemented. Local previews, cache management and portable archives that include the original linked files remain planned.

Workspace backups are unencrypted `.bdworkspace` data files. They exclude original local files, absolute paths and private resolver registry entries. Keep backup files in a secure location; when restoring on another device, users must choose the source files again to reconnect resource references.

## Implemented local file-reference behaviour

- Choose a local file from the operating-system file picker.
- Accept a bounded allowlist of office documents, spreadsheets, presentations, text, PDF, common image, audio and video files, up to 100 MB per file.
- Store the canonical path only in a private registry under the application's user-data directory. The registry uses restrictive file permissions and atomic writes.
- Return only an opaque resource ID and safe display metadata to the renderer. Workspace records and portable exports do not contain absolute paths or private resolver keys.
- Add, edit, search and remove file references in the Business Resources page. Each record stores an opaque ID, filename, extension, size, modification time, title, category, description and related Business project IDs.
- New Business workspaces include a dedicated Resources page; legacy Business workspaces receive its page kind during migration without changing existing pages or business records.
- Search, edit and remove references and open the source using its normal desktop application.
- Removing a resource reference removes only the registry mapping. It never deletes or alters the original file.
- Broken or moved references report that the original file is unavailable; the file is not recreated, copied or uploaded.
- Resource files stay on the device and are never uploaded or synchronised. PDF files can be referenced and opened as local files; Workspace does not convert PDFs.

## Planned resource improvements

- Inspect file signatures, byte size, dimensions and supported media type before generating previews.
- Generate local previews asynchronously and keep the preview cache bounded.
- Preserve source files; deleting a preview must never delete the source asset.
- Add portable project archives that bundle selected source files as well as Workspace metadata, with progress, integrity checks and safe cancellation.
- Improve handling for moved files, renamed files, unsupported media and cache eviction.
- Keep absolute paths, usernames, device IDs and private local resolver keys out of all portable exports. Current `.bdworkspace` backups include approved Workspace records and resource metadata only, not source files or local path-registry entries.

## Ownership

Workspace owns project membership, navigation, resource links and resource-reference UX. Each product retains authority over its own content and file schema. Common Libraries owns neutral metadata contracts; Engine may provide low-level native file inspection and image processing. Workspace opens a referenced file with its normal desktop application rather than copying the specialist editor or importing source content as duplicate Workspace content.

## Acceptance checks

Test broken local references, moved files, unsupported media, oversized files, duplicate resource IDs, registry permission handling, damaged registry recovery, project link validation, removal without source deletion, cross-workspace references, cancellation and portable export behaviour.
