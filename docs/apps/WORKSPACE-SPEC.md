# Brightdesk Workspace — implementation specification

## Purpose

Brightdesk Workspace is the tenth application in Brightdesk Office Suite and the central place to organise personal work and business work. It connects workspaces, project context, pages, decisions, tasks and local resources without replacing the specialist Brightdesk applications.

Microsoft Loop is the closest workflow reference for connected workspaces and pages. Modern Microsoft productivity software and Fluent UI conventions are the UI/UX quality reference. Brightdesk must retain its own name, identity, product icon, artwork and visual system.

## Product modes

Personal and Business are first-class workspace types in the same free application. They are not separate editions, subscriptions, trials or feature tiers.

### Personal workspaces

Support individual projects, personal organisation, goals, research, notes, checklists, plans and local resources. Users can create multiple personal workspaces.

### Business workspaces

Support an individual business owner or professional organising business work locally. The planned business foundation includes:

1. Business overview: active projects, priorities, upcoming milestones, due actions and recent decisions.
2. Clients and contacts: local organisation and contact records, notes and links to related projects.
3. Projects: briefs, objectives, status, milestones, deliverables, checklists and supporting resources.
4. Meetings and decisions: agenda, minutes, decisions, action items and follow-ups.
5. Operations and knowledge: policies, standard operating procedures, business plans, onboarding information, reference pages and repeatable checklists.
6. Goals and planning: objectives, initiatives, progress notes and review summaries.
7. Resources: references to local files and Brightdesk-owned content.

Business workspaces must be useful to a sole trader, small business owner or individual professional without requiring an online team service. Names and responsibilities may be recorded as local text, but they do not create user accounts or remote identities.

## Current implementation in version 0.1.0

The local source now provides:

- Separate Personal and Business workspace contexts, local workspaces and protected final-workspace behaviour.
- Workspace Home dashboard, recent pages, context-aware summaries and direct shortcuts to all Business areas.
- Page creation, editing, searching and deletion; local headings, paragraphs, bullets, callouts, dividers and checklists.
- Six built-in page starts: blank page, project brief, meeting notes, decision record, procedure and personal plan.
- Per-page typography selection, including Aptos only when the user's licensed family is already installed locally.
- Business overview, project register, client/contact directory, meetings and decisions, operations and procedures, goals and planning, and local resource references.
- Local versioned `.bdworkspace` backups and non-destructive restore as additional workspace copies. Backups validate the file format and relationships, remap record IDs, exclude absolute paths/private registry data and original source files, and are saved atomically.
- Local migration of legacy workspace data, with Business resource-path resolution kept in the main process.

Business records and resource metadata stay on the device. Resource references use opaque IDs; the private registry holds paths. Removing a reference never deletes the original file. Backups are unencrypted and do not contain original linked files; users must keep backup files secure and reselect source files after restoring on another device. PDF files may be referenced and opened normally; Workspace does not convert PDF files.

## Local page templates

Page creation uses an accessible in-app dialog with six built-in starts: blank page, project brief, meeting notes, decision record, procedure and personal plan. Template content uses only supported local Workspace blocks. The chosen template identifier is retained in workspace data and portable Brightdesk Workspace backup files. Templates are included free and work offline; no account, hosted service or external integration is required.

## UI and UX requirements

Use accessible in-app dialogs for creating pages from local templates and renaming pages or workspaces. Avoid browser prompt dialogs for these core editing workflows; if a local save fails, roll the edit back and keep the dialog open so the user can correct or retry.


The experience must be strongly Microsoft-familiar while remaining an original Brightdesk product.

- Use a consistent left navigation system with a clear Personal / Business context selector and visible workspace hierarchy.
- Provide a focused Home/dashboard view, recent work, pinned workspaces and clear create actions.
- Use a top command bar or contextual toolbar for common actions, with predictable menus, dialogs, tabs and property controls.
- Keep page title, workspace identity and save state visible.
- Use familiar command grouping, clear labels, consistent icon placement and useful empty states.
- Maintain readable typography, restrained colour, subtle borders, consistent spacing and predictable component behaviour.
- Provide keyboard navigation, visible focus, accessible names, status announcements, reduced-motion support and sensible responsive layouts.
- Use Brightdesk's original brand mark, Workspace icon and approved accent. Do not use Microsoft logos, trademarks as product identity, Microsoft product icons or proprietary artwork.
- Fluent UI source may be integrated only after its full local dependency closure, licence notices, accessibility behaviour, offline packaging and regression tests are verified. The source snapshot currently stored under src/vendor/microsoft/fluentui-web-components/ is not yet wired into the renderer.

## Brightdesk application ownership

Workspace owns the organisation and context around work, not every type of content.

| Brightdesk application | Content ownership |
| --- | --- |
| Pages | Full documents, proposals, reports and letters |
| Sheets | Spreadsheets, calculations, budgets and reports |
| Decks | Presentations |
| Notes | Detailed notebooks and reference notes |
| Database | Structured databases and records |
| Forms | Forms and surveys |
| Lists | Structured lists and registers |
| Planner | Project plans, buckets and scheduled work |
| To Do | Personal tasks and reminders |
| Workspace | Personal/business spaces, project context, briefs, meeting records, decisions, procedures, local references and suite navigation |

Workspace may present summaries and local references to other products. It must open the owning product for specialist editing rather than copying its editor or taking ownership of its data schema.

## Data and privacy

- Keep all workspace content local by default and usable offline.
- Use local storage/repositories with tested recovery and migration.
- Provide safe backup/export and restore paths; uninstall must not silently remove user-created data.
- Do not add accounts, sign-in, profiles, invitations, online permissions or customer portals.
- Do not add cloud sync, real-time coauthoring, remote collaboration, external CRM/office integrations or hosted storage.
- Do not upload client, contact, staff, project, meeting or other customer data.
- Treat `.bdworkspace` backups as unencrypted business-data files; clearly tell users to keep them in a secure location. Backups include approved records and safe resource metadata only, not original resource files, absolute paths or private resolver keys.
- Do not expose absolute file paths in Workspace records or portable exports. File references use opaque local IDs; the private path registry remains in the device's application data.
- Do not add telemetry, analytics, advertising, behavioural tracking or crash-report uploads.
- Do not add paid tiers, subscriptions, trials, upgrade prompts, in-app purchases, billing or feature locks. All Personal and Business functions are free forever.
- Do not add a PDF conversion feature or dependency.
- Any product update checks and downloads must follow the official Brightdesk update policy. Normal product work must not depend on a network connection.

## Data model and migration requirements

Before adding workspace type or business records:

- Preserve the existing brightdesk-workspaces-v1 data.
- Treat legacy workspaces with no type as Personal during migration.
- Do not discard, overwrite or silently relocate existing pages or blocks.
- Give new workspaces an explicit Personal or Business type.
- Keep data ownership clear between workspace-level records and pages.
- Validate identifiers, required fields, dates and record relationships.
- Make migrations idempotent and cover legacy, partial, malformed and newer-version data.
- Keep local business records isolated from unrelated Personal workspaces unless the user explicitly places a resource in both contexts.

## Acceptance checks

1. Existing version 0.1.0 workspace data loads without loss and legacy workspaces are migrated to Personal by a tested migration.
2. Users can create, rename and delete Personal and Business workspaces without deleting the final workspace of a context or leaving invalid selection state.
3. Switching between Personal and Business never mixes records, page lists, searches or filters.
4. Personal workspaces support page creation, editing, search, content blocks, checklists and local persistence.
5. The six built-in page templates create the expected supported blocks; unknown template IDs are rejected.
6. Business overview and project records can be created, viewed, updated, searched and safely deleted.
7. Client/contact records can be created, edited, searched, deleted and linked locally to projects without external requests.
8. Meeting and decision records can be created, edited, searched and deleted locally, including agendas, attendees, notes, outcomes and follow-up actions.
9. Procedures, policies, onboarding material and goals can be organised as local Business records.
10. Business Overview shows accurate local counts and summaries and provides working shortcuts to the Business sections.
11. Business Resources accepts only approved local file types and size limits, keeps absolute paths in the private main-process registry, and never deletes source files when references are removed.
12. Backup files are size/schema/relationship validated, restore as additional copies without overwriting existing workspaces, and roll back safely when local persistence fails.
13. All normal workflows operate offline; no customer data leaves the device. No accounts, subscriptions, paid tiers, ads, telemetry, collaboration or remote AI are introduced.
14. Keyboard, screen-reader, focus, reduced-motion and responsive checks pass for the new UI.
15. Automated application and native-engine tests pass; a running packaged Electron application is verified before release readiness is claimed.
16. Windows, macOS and Linux installers, fresh installs, upgrades, uninstall behaviour, independent launch, Suite launch integration and local-data retention are verified separately before each platform is marked ready.

## Delivery sequence

### Implemented in version 0.1.0 source

- [x] Personal and Business contexts, migration and safe workspace switching.
- [x] Home dashboard, Business navigation and Microsoft-familiar page editing.
- [x] Business overview, projects, clients/contacts, meetings/decisions, procedures, goals and local Resources.
- [x] Six built-in local page templates.
- [x] Versioned local backup and restore-as-copies, including strict validation, atomic writes and rollback on save failure.
- [x] Product boundaries, local-data handling and user-facing backup limitations documented.
- [x] Application tests, Rust/native-engine checks, README freshness and installer-configuration validation pass on the merged source commit.

### Still required before a customer release

- [x] Keyboard, focus, reduced-motion and responsive review, and an automatic WCAG 2.2 A and AA check, in the real program on Linux (18 December 2026).
- [ ] Review with a real screen reader by a person.
- [x] Windows (NSIS), macOS (DMG, PKG, ZIP) and Linux (AppImage, DEB) built and verified from main 5b9e692, publishing off: [run 50243323243](https://github.com/conz20/Brightdesk-Workspace/actions/runs/50243323243). Use `product-installers.yml`; `desktop-installers.yml` stops before building because it does not install the dependencies.
- [ ] Build them again after the latest fixes are on main, and check that the Mac PKG always installs in Applications.
- [x] Fresh install, terms, independent launch, making a page, closing and reopening, upgrade over an earlier 0.1.0 build (d91824a), uninstall, data kept after uninstall, and reinstall: passed on GitHub's Windows, macOS 26 (Apple silicon) and Ubuntu computers with the NSIS, PKG and DEB installers. The DMG, ZIP and AppImage were opened and hold the program, but were not started.
- [ ] Launch from an installed Brightdesk Suite on each system.
- [ ] Open the downloaded installers on a person's own computer. The installers are unsigned, so Windows and macOS are expected to warn.
- [x] Licence texts, third-party notices and terms are inside the installed program on all three systems.
- [ ] Review the installer agreements, checksums and final release contents.
- [ ] Obtain explicit release approval before publishing any download or GitHub Release.

## Release controls

- Product identity remains Brightdesk Workspace.
- Product version remains 0.1.0 unless explicitly authorised.
- Keep customer-facing product naming free of internal keys such as loop.
- Keep the product independently launchable and compatible with the existing Brightdesk Suite launcher.
- Never redesign or replace the existing Suite launcher from this repository.
- No GitHub Release or customer download may be described as ready until all applicable release checks have passed.
