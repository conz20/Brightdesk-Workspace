# Claude instructions — Brightdesk Workspace

@AGENTS.md
@docs/OFFLINE_FIRST_OPTIONAL_ONLINE_REQUIREMENTS.md

For work on this product, the offline-first and optional-online contract is mandatory. Keep the work focused on that contract when it is the task. Inspect the actual implementation, make the required behaviour work end to end, and add automated tests for the offline path, connection loss, reconnection and network/privacy boundaries. Do not mark a requirement complete based on documentation or a prototype. Report any platform that has not been tested as outstanding.

## Application-local implementation and evidence

This is a standalone product repository. Work only in Brightdesk Workspace. Brightdesk Suite is a separate task and must not be modified, used as a runtime dependency, or treated as the status authority for this app.

Read `docs/OFFLINE_FIRST_OPTIONAL_ONLINE_REQUIREMENTS.md` and `docs/OFFLINE_FIRST_IMPLEMENTATION_STATUS.md` before changing code.

- Implement and prove local workspace creation, editing, navigation, block organisation, resources, search, save/reopen and backup/recovery offline.
- Keep workspace pages, blocks, files and resource metadata local. Only official Brightdesk update checks and user-directed official language-resource acquisition may use the network.
- Preserve work during connection loss and restore optional features without restarting.
- Preserve the existing Rust N-API engine, JS fallback and packaging. Integrate Rust into a real local workspace operation only where profiling proves a benefit.
- Do not add remote embeddings, remote AI, cloud-sync, cloud sharing or network calls to Rust.
- Verify Rust format, Clippy, Cargo tests, Node/N-API tests, fallback parity and native loading from packaged Windows, macOS and Linux apps.
- Record exact commit, OS/version/architecture, commands, results, benchmark and reports in the local status file.
- Do not modify Brightdesk Suite or another application repository. Do not change unrelated features or toolchain pins.
