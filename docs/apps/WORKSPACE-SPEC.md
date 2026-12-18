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

The existing local Workspace implementation provides:

- Create, rename and delete workspaces, while protecting the final workspace.
- Create, rename and delete pages inside a workspace, while protecting the final page.
- Add, edit, delete and reorder paragraph, heading, bullet, callout, divider and checklist blocks.
- Add, edit, complete and remove checklist items.
- Search page titles and block content.
- Choose and persist a font family per page, including Aptos family choices only when licensed fonts are already installed locally.
- Save workspace data locally on the current device.

The current implementation opens to a Home dashboard with context-aware summary cards, recent local pages, workspace shortcuts, and local Backup and Restore actions. Versioned `.bdworkspace` backups include all Personal and Business records while excluding absolute file paths and private registry details. Restore adds remapped copies of the imported workspaces and preserves existing workspaces. Resource references retain safe labels and opaque IDs, but the backup does not include the original linked files; on another device, add those source files again as new local resource references. It provides separate Personal and Business workspace contexts, type-aware workspace creation, Personal empty-state and Business starter pages for overview, clients and contacts, projects, meetings and decisions, operations and procedures, and goals and planning. The Business Projects page includes a local project register with create, edit, search, independent status and priority filters, due-date and delete controls. The Business Resources page supports adding, editing, searching, opening and removing approved local file references. Workspace records contain only opaque IDs and safe metadata; absolute file paths remain in the private main-process registry, and deleting a reference does not delete the source file. Related Business project links are validated locally. The Clients and contacts page includes a local directory with organisation/client name, contact person, email, phone, notes and links to projects in the same Business workspace. Client records remain local, project links are validated, and deleting a project removes that link without deleting the client. Project and client/contact data never leave the device. Legacy workspaces without a recognised type are migrated as Personal without changing their pages or blocks. The Business overview page now provides a local dashboard with active project, client/contact, meeting/decision and goal counts, outstanding project due dates, overdue projects, procedures needing review, at-risk goals, recent meeting/decision records and direct shortcuts into those Business sections. Counts and lists are derived from the current Business workspace on this device. The Meetings and decisions page stores searchable local meeting and decision records with dates, attendees or stakeholders, agendas, notes, decisions and follow-up actions. Records can be created, edited and deleted without network access. The Operations and procedures page supports local procedure, policy, onboarding and reference records, including summary, detailed steps, category, responsible owner, draft/active/review/retired status, review date, search, editing and deletion. The Goals and planning page stores local business objectives with description, category, planned/in-progress/at-risk/completed status, percentage progress, target dates and measurable success criteria. Goals can be created, edited, searched and deleted in their Business workspace.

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

1. Existing version 0.1.0 workspace data loads without loss and is classified as Personal by a tested migration.
2. Users can create, rename and delete Personal and Business workspaces without deleting the final workspace of a context or leaving invalid selection state.
3. Switching between Personal and Business never mixes records or page lists.
4. Personal workspaces support the existing page and content-block workflows.
5. Business workspace overview and project records can be created, viewed, updated, searched and safely deleted.
6. Client/contact records can be created, edited, searched, deleted and linked locally to projects without external requests.
7. Meeting and decision records can be created, edited, searched and deleted locally, including agendas, attendees, notes, outcomes and follow-up actions.
8. Business Overview shows accurate local counts and summaries and provides working shortcuts to the underlying sections.
8. Procedures, policies and goals can be organised as local Workspace content.
9. Workspace can open the correct owning Brightdesk application for specialist content without replacing that application's editor.
10. All normal workflows operate offline; no customer data leaves the device.
11. Keyboard, screen-reader, focus, reduced-motion and responsive checks pass for the new UI.
12. Automated tests pass; the running Electron application is verified before a release-readiness claim.
13. Windows, macOS and Linux installers, upgrades, uninstall behaviour and local-data retention are verified separately before each platform is marked ready.

## Delivery sequence

1. Establish data migration tests and explicit Personal / Business workspace metadata.
2. Add the Home view, context switching and Microsoft-familiar navigation.
3. Deliver Business overview and project records.
4. Add client/contact directory, meetings/decisions and operations/knowledge.
5. Add goals, local resource references, starter templates and Brightdesk suite connections.
6. Complete accessibility, offline, backup/restore, data migration and cross-platform verification.

## Release controls

- Product identity remains Brightdesk Workspace.
- Product version remains 0.1.0 unless explicitly authorised.
- Keep customer-facing product naming free of internal keys such as loop.
- Keep the product independently launchable and compatible with the existing Brightdesk Suite launcher.
- Never redesign or replace the existing Suite launcher from this repository.
- No GitHub Release or customer download may be described as ready until all applicable release checks have passed.
