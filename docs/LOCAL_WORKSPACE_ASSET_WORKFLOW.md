# Local Workspace asset workflow

> **Status:** Product implementation brief. It is not a claim that these workflows are already complete.

## Scope

Brightdesk Workspace owns project navigation, connected local resources, project content and references to files managed by other Brightdesk products. Shared processing may provide safe metadata and preview operations without creating cloud storage or collaboration.

## Required behaviour

- Resolve assets from product-managed local storage or explicit file selection.
- Keep opaque local asset identifiers separate from portable document references.
- Inspect file signatures, byte size, dimensions and supported media type before preview.
- Generate local previews asynchronously and keep the preview cache bounded.
- Preserve source files; deleting a preview must never delete the source asset.
- Make project archive and restore operations recoverable, with progress and safe cancellation.
- Avoid fetching external URLs or syncing content to hosted services.
- Exclude absolute paths, usernames, device IDs and private local resolver keys from portable exports.

## Ownership

Workspace owns project membership, navigation, resource links and archive UX. Each product retains authority over its own content and file schema. Common Libraries owns neutral metadata contracts; Engine may provide low-level native file inspection and image processing.

## Acceptance checks

Test broken local references, moved files, unsupported media, oversized previews, cache eviction, project archive integrity, interrupted restore, cancellation and portable export behaviour.