# Brightdesk Workspace — product design brief

## Product purpose

Brightdesk Workspace is the personal and business organisation hub of the Brightdesk Office Suite. It brings the context around a person's work together: projects, pages, notes, checklists, clients, meetings, decisions, procedures, goals and local resources.

It is not another full word processor, spreadsheet, presentation editor, notebook, database, form builder, list manager, project planner or personal task manager. Those responsibilities remain with the corresponding Brightdesk applications. Workspace connects the work, preserves its context and provides a clear place to start.

## Product principles

1. Personal and Business are equally important. A person can organise everyday life and professional work in the same application without paying for a Business edition or maintaining a second installation.
2. Microsoft-familiar, Brightdesk-owned. The interface should feel familiar to people who use modern Microsoft productivity software: clear navigation, command bars, contextual toolbars, menus, dialogs, cards, tables, predictable interaction states and accessible keyboard behaviour. Microsoft Fluent UI conventions are the primary reference for interaction quality and visual organisation. Brightdesk branding, wording, icons, colours and original artwork remain authoritative.
3. Local-first and private. Workspaces and their content are stored on the device by default. Core work must remain usable offline.
4. Free forever. Personal and Business functions are included. No subscription, paid tier, trial, in-app purchase, billing screen or feature lock.
5. A coherent suite. Workspace links to the other Brightdesk applications and lets each application remain responsible for its own specialist content.
6. Honest availability. Documentation and the interface must distinguish implemented features from planned features. A design concept is not a running-app screenshot or proof of implementation.

## Information architecture

### Home

The opening view should provide a familiar productivity landing page with:

- A clear Personal / Business context selector.
- Recent and pinned workspaces.
- Recently opened pages and projects.
- Quick actions to create a workspace, page, project or meeting note.
- Search across the current local Workspace content.
- A useful empty state with starter templates rather than a blank screen.

### Personal

Personal workspaces support individual projects, life administration, plans, goals, research, notes, checklists and saved local resources. Multiple personal workspaces can be created and organised independently.

### Business

Business workspaces provide a practical local operating hub for a business owner or individual professional. The planned business areas are:

- Overview: active projects, priorities, upcoming milestones, due actions and recent decisions.
- Clients and contacts: locally stored organisation and contact records, relationship notes and links to relevant projects.
- Projects: project briefs, objectives, status, milestones, deliverables, checklists and supporting material.
- Meetings and decisions: agendas, minutes, decisions, action items and follow-up notes.
- Operations and knowledge: procedures, policies, business plans, onboarding material, reference pages and repeatable checklists.
- Goals and planning: business objectives, initiatives, review notes and progress summaries.
- Resources: links to local files and content owned by Brightdesk applications. Workspace must not upload, sync or silently copy a source file into a hosted service.

These areas are a product direction and roadmap, not a claim that every business workflow already exists in version 0.1.0.

### Pages and content

Pages are flexible, readable canvases inside a workspace. The editor supports headings, paragraphs, bullets, callouts, dividers and checklists, with an in-app page-creation dialog and built-in blank, project brief, meeting notes, decision record, procedure and personal plan templates. Future additions may include richer tables, reusable local components, page covers, embedded local references and structured business records, provided they remain within Workspace's ownership boundaries.

### Suite connections

- Brightdesk Pages: full documents, proposals, letters and reports.
- Brightdesk Sheets: calculations, budgets, tables and reporting.
- Brightdesk Decks: presentations.
- Brightdesk Notes: detailed notebooks and reference notes.
- Brightdesk Database: structured records and databases.
- Brightdesk Forms: forms and surveys.
- Brightdesk Lists: structured registers and tracking.
- Brightdesk Planner: project schedules, buckets and task planning.
- Brightdesk To Do: personal tasks and reminders.
- Brightdesk Workspace: project/business context, connected pages, decisions and navigation across the work.

Workspace may show a compact summary or a local reference to content owned by another product. It must open that product for advanced editing instead of duplicating its primary editor or data model.

## Visual and interaction direction

Use modern Microsoft productivity applications as the quality and familiarity benchmark, with Microsoft Loop as a workflow reference for connected workspaces, pages and reusable content.

Expected patterns:

- A stable left navigation rail with clear workspace and section hierarchy.
- A focused top command area with page/workspace identity, search and contextual actions.
- Consistent primary, secondary and quiet button treatments.
- Familiar menus, command groups, tabs, dialogs, property panels and context menus.
- Readable typography, comfortable content width, clear information density and predictable spacing.
- Subtle borders and surfaces, restrained elevation and clear selected, hover, focus, disabled, loading and empty states.
- Responsive layouts that adapt without hiding essential actions.
- Keyboard navigation, visible focus, meaningful labels, accessible status announcements and reduced-motion support.

Use Fluent design principles and licensed reusable components only where their complete local dependency closure, notices, accessibility and offline behaviour have been verified. The currently preserved Microsoft Fluent UI Web Components snapshot is not wired into runtime; it must not be treated as an integrated component library until that work is complete.

Do not copy Microsoft's logos, product icons, proprietary artwork, exact branded screens or Microsoft product identity. The interface must remain recognisably Brightdesk, using the original Workspace icon and approved Brightdesk visual system.

## Data, privacy and commercial rules

- No subscription, paid edition, trial, upgrade prompt, in-app purchase, billing, account, profile, login or activation server.
- No required cloud storage, cloud sync, shared live workspaces, real-time collaboration, customer portal or remote AI.
- No telemetry, analytics, advertising, behavioural tracking or crash-report uploads.
- No uploading customer content or personal/business records to external services.
- No runtime network dependency for normal product work. Any permitted update traffic must follow the shared official-Brightdesk update policy.
- Local backup, export, restore and uninstall behaviour must protect user-created data.
- No PDF conversion feature or PDF conversion dependency.

Business records may include client, contact and staff details entered by the device's user. They remain local. Workspace can record a person's name or role as text, but must not imply that the person has a separate account, login, remote permissions or live collaboration capability.

## Current implementation baseline

The current main implementation includes:

- Local workspace creation, renaming and deletion, while protecting the final workspace.
- Page creation, renaming, deletion and page search.
- Paragraph, heading, bullet, callout, divider and checklist blocks.
- Checklist item creation, editing, completion and removal.
- Block reordering and deletion.
- Per-page font selection, including local-system-only Aptos choices.
- Local persistence in the Workspace editor.

The current Workspace editor opens to a Home dashboard with recent local pages, context-aware summaries, quick actions and links to the selected context's workspaces. It provides separate Personal and Business contexts, workspace creation by type, and Business starter pages for overview, clients and contacts, projects, meetings and decisions, operations and procedures, and goals and planning. The Business Projects page now has a local project register with create, edit, search, progress status, priority, due dates and delete controls. Existing workspaces without a type are migrated as Personal while preserving pages and blocks. The Clients and contacts page now includes a structured local directory for organisations, contact people, email, phone, notes and related Business projects. The Meetings and decisions page supports local meeting and decision records with dates, attendees, agendas, notes, outcomes and follow-up actions. Business Overview summarises active projects, clients/contacts, meetings/decisions, goals, project deadlines, overdue projects, procedures needing review and at-risk goals, with direct navigation to the relevant sections. The Operations and procedures page supports local procedures, policies, onboarding and reference records with owners, statuses and review dates. Goals and planning supports measurable local business objectives, progress, status, target dates and success measures.

The Business Resources page supports local file references with opaque IDs, categories, descriptions, related Business projects, search and opening in the operating system's default application. Actual paths remain in a private device-local registry and are not written into Workspace records or portable exports. Removing a reference never deletes the original. PDFs may be referenced and opened, but Workspace does not convert them. Local previews remain planned. Versioned local workspace backup/restore is available through a `.bdworkspace` file. Backups contain personal/business records and safe file-reference metadata but do not copy the original files or private absolute paths; restore adds workspaces without overwriting existing data.

The product design image in assets/previews/workspace.svg is concept artwork, not a screenshot of the running application.

## Delivery priorities

1. Keep the existing local data readable and establish a safe, tested migration path before changing the workspace data model.
2. Introduce Personal and Business workspace types without charging for either or separating them into different applications.
3. Continue refining the Microsoft-familiar Workspace navigation, Home dashboard and accessible command patterns.
4. Deliver business foundations in focused slices: business overview and projects first, followed by clients/contacts, meetings/decisions, operations/knowledge and goals.
5. Expand clear local cross-links to the other Brightdesk applications and add richer reusable components without duplicating specialist app functionality.
6. Validate persistence, restart recovery, offline use, keyboard access, accessibility, data portability and Windows/macOS/Linux desktop behaviour.

## Non-negotiable product boundaries

- Product name: Brightdesk Workspace.
- Customer version remains 0.1.0 unless explicitly authorised.
- It remains the tenth product in the ten-product Brightdesk Office Suite.
- It remains an independently launchable desktop application and can be opened from Brightdesk Suite.
- Do not redesign or replace the existing Brightdesk Suite launcher.
- Do not add Outlook, OneDrive, Teams or another product to this repository.
- Do not change any other Brightdesk application's ownership of its specialist content.
