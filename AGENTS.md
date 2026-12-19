# Brightdesk Workspace contributor instructions

## Runtime
Use exactly Node.js **26.14.0 LTS**. Keep the version aligned across package.json, package-lock.json, .node-version, .nvmrc, .npmrc, the development container and CI.

## Product identity
This repository builds **Brightdesk Workspace** only. Use this exact name in customer-facing text, desktop installer names, release titles and documentation. The product opens directly into its own workspace; product switching is disabled.

The historical `loop` value is an internal build compatibility key for Brightdesk Workspace. Keep it internal; never display it as the product name.

## Approved Brightdesk range
The complete Brightdesk Office Suite contains exactly: Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do and Workspace. This repository is for Brightdesk Workspace; do not add another product here.

Outlook, OneDrive, Teams and all unapproved products are excluded.

## UI and product direction

Brightdesk Workspace must serve both Personal and Business use within the same application. Neither context is a paid edition or feature tier. Business workflows should cover local business overview, projects, clients/contacts, meetings/decisions, operations/knowledge and goals as implementation is delivered.

Use modern Microsoft productivity software and Fluent UI conventions as the UI/UX familiarity benchmark: clear left navigation, workspace hierarchy, a focused command area, contextual actions, consistent menus and dialogs, useful empty states, accessible keyboard behaviour and responsive layouts. Keep Brightdesk's original branding, product name, icons, artwork and approved visual system. Do not copy Microsoft's proprietary product identity or artwork. The preserved Fluent UI source snapshot is not a runtime dependency until its full local dependency closure, notices, accessibility and offline packaging have been verified.

Keep planned functionality clearly marked as planned until code and tests exist. Preserve the local-first, offline, free-forever product contract: no subscriptions, paid tiers, trials, billing, accounts, sign-in, cloud sync, live collaboration, telemetry, ads, analytics, crash uploads or customer-content uploads. Do not add PDF conversion.

## Engineering
Keep Electron responsible for the desktop interface and product lifecycle. Use the shared Rust Node-API engine for bounded local processing and vector operations. Preserve the JavaScript fallback. Rust must not add network access, telemetry, credentials or remote data upload.

Keep product data local by default. Preserve existing tests and licence notices. Do not change customer version **0.1.0** without approval.

## Desktop distribution
Build Windows, macOS and Linux desktop installers with the Workspace-specific commands in package.json. Build and verify the native engine, checksums and platform artifacts before describing a platform as ready.

Keep publishing disabled in ordinary build jobs. Never publish a GitHub Release without explicit owner approval.


## Mandatory Brightdesk portfolio isolation

This repository belongs only to the Brightdesk portfolio. The complete cross-repository allowlist is this exact set of 29 repositories owned by `conz20`:

- `conz20/Brightdesk-suite`
- `conz20/Brightdesk-Pages`
- `conz20/Brightdesk-Sheets`
- `conz20/Brightdesk-Decks`
- `conz20/Brightdesk-Notes`
- `conz20/Brightdesk-Database`
- `conz20/Brightdesk-Forms`
- `conz20/Brightdesk-AI`
- `conz20/Brightdesk-Lists`
- `conz20/Brightdesk-Planner`
- `conz20/Brightdesk-To-Do`
- `conz20/Brightdesk-Workspace`
- `conz20/Brightdesk-Fonts`
- `conz20/Brightdesk-Localization`
- `conz20/Brightdesk-Engine`
- `conz20/Brightdesk-Design-System`
- `conz20/Brightdesk-Common-Libs`
- `conz20/Brightdesk-Common-Actions`
- `conz20/Brightdesk-Developer-Tools`
- `conz20/Brightdesk-Extensions`
- `conz20/Brightdesk-Wiki`
- `conz20/Brightdesk-Release-Tools`
- `conz20/Brightdesk-Services`
- `conz20/Brightdesk-Type-Preview`
- `conz20/Brightdesk-Assets`
- `conz20/Brightdesk-Printing`
- `conz20/Brightdesk-Voice`
- `conz20/Brightdesk-Archives`
- `conz20/Brightdesk-Resource-Delivery`

Rules for every contributor, AI agent, workflow, scheduled job, event forwarder, audit, backup, restore, scan, report and Project #4 operation:

1. Treat the list above as a strict allowlist, not a naming convention. A `Brightdesk-` prefix, search result, installed-app entry or repository-owner match is not sufficient.
2. Validate the exact owner and full repository name against the allowlist before reading repository contents or processing issues, pull requests, branches, commits, workflow runs or metadata.
3. Never clone, fetch, inspect, back up, restore, scan, build, report on, dispatch events for, or track a repository outside this allowlist.
4. Project #4 may contain and reconcile work only from these 29 repositories. Never create a Project #4 card from an unapproved source or an unverified source marker.
5. Scope GitHub App tokens, checkouts, API calls and automation fan-out to the exact allowed repositories. Do not use owner-wide or prefix-based fallbacks.
6. If an inventory is incomplete or a source cannot be matched exactly, fail closed and make no board changes. Do not silently widen the scope.
7. Adding a repository to the allowlist requires a separate, explicit owner instruction and coordinated updates to the monitor, event receiver, token scopes, tests and repository instructions.

No unrelated repository or project is part of Brightdesk. Keep all Brightdesk work, automation, credentials, tracking, documentation and artifacts inside the allowlist above. Read this rule together with `.github/skills/brightdesk-portfolio-boundaries/SKILL.md` where that skill exists.
