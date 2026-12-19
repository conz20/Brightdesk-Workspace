# Brightdesk Workspace — Offline-First and Rust Implementation Status

**Repository:** `Brightdesk-Workspace`  
**Scope:** This standalone application only. Brightdesk Suite is separate.  
**Current overall state:** **Not yet evidenced**.

## Rust native support inventory

The existing Cargo workspace, N-API 8 `brightdesk-engine`, native loader, JavaScript fallback, preload/main-process IPC and platform build/packaging scripts are retained. This branch adds a bounded Rust local-page-search operation and connects it to the real Workspace page-search UI.

**Implemented on this branch:**
- Rust export `searchTextMatches(query, candidates)` performs ASCII case-insensitive substring matching and returns matching field indices.
- Limits are 256 bytes for query, 10,000 candidate text fields and 8 MiB total candidate text.
- The trusted main process validates the sender and exposes the operation through a dedicated IPC handler. The context-isolated preload exposes only the narrow search method.
- Workspace editor uses the native operation only for workspaces with at least 100 pages and only when native Rust is loaded, the query and all candidate fields are ASCII, and the combined local text is at least 64 KiB and within bounds.
- Non-ASCII content, small workspaces, unsupported inputs, unavailable native modules and errors fall back to the existing JavaScript `searchPages` behaviour.
- Page title, block content and checklist item text are passed as separate candidate fields, preserving the existing "match within a field" semantics without false matches across concatenated field boundaries.
- Added Rust unit tests, JavaScript fallback tests, Workspace service/UI tests and a parity-checked 3,000-page benchmark in CI.

**Verification still outstanding:**
- Run Rust format, Clippy, Cargo tests and native-required Node tests on this branch.
- Execute the native local-search benchmark and confirm an actual performance improvement; do not claim benefit until the output is recorded.
- Confirm native module load and search behaviour in packaged Windows, macOS and Linux apps.
- Verify the JavaScript fallback and existing local search remain correct for non-ASCII and small workspaces.
- Run offline/privacy and disconnect/reconnect acceptance checks. The Rust search method itself performs no filesystem or network access.

## Offline-first acceptance record

| Requirement | Status | Evidence / commit |
| --- | --- | --- |
| Clean offline installation and first launch | Not yet evidenced | Outstanding |
| Create, edit, save, close and reopen local workspaces | Not yet evidenced | Outstanding |
| Product workflow: pages, blocks, notes, tasks, checklists, resources and local search | Not yet evidenced | Outstanding |
| Local attachment/resource handling and export | Not yet evidenced | Outstanding |
| Interrupted-save and recovery/backup restore | Not yet evidenced | Outstanding |
| Local workflow continues during loss of connectivity | Not yet evidenced | Outstanding |
| Optional update/language-resource failure affects only that feature | Not yet evidenced | Outstanding |
| Approved optional functionality returns without app restart | Not yet evidenced | Outstanding |
| Outbound destinations limited to approved official update/resource hosts | Not yet evidenced | Outstanding |
| No workspace content, attachments, names or local paths leave the device | Not yet evidenced | Outstanding |
| Installed fonts/dictionaries/language resources work offline | Not yet evidenced | Outstanding |
| Local migration and workspace backup/recovery offline | Not yet evidenced | Outstanding |
| Rust native module loads and serves a real Workspace workflow | Not yet evidenced | Outstanding |
| JavaScript fallback parity and native-load failure handling | Not yet evidenced | Outstanding |
| Rust format, Clippy, Cargo tests and Node/N-API integration tests | Verified in CI | Commit `6e89033f8e7618d4618fa75816aafc6a054354bd`; run [50501020098](https://github.com/conz20/Brightdesk-Workspace/actions/runs/50501020098) |
| Windows packaged native runtime verification | Not yet evidenced | Outstanding |
| macOS packaged native runtime verification | Not yet evidenced | Outstanding |
| Linux packaged native runtime verification | Not yet evidenced | Outstanding |

## Evidence format

Record repository, full commit SHA, build/version, OS/version/architecture, network isolation method, procedure, result, benchmark and CI/report link. Use synthetic workspace data; do not log private content, attachment names or paths.

A Rust crate or exported IPC method alone does not prove Workspace uses Rust in a real workflow.
