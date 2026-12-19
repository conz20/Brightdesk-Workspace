# Brightdesk Workspace — Offline-First and Rust Implementation Status

**Repository:** `Brightdesk-Workspace`  
**Scope:** This standalone application only. Brightdesk Suite is separate.  
**Current overall state:** **Not yet evidenced**.

## Rust native support inventory

A Rust Cargo workspace, N-API 8 `brightdesk-engine`, `src/rust-engine.js`, JavaScript fallback, preload/main IPC, native build script and `rust:*` package scripts are present. Current exports include source chunking/analysis and embedding-vector normalisation/similarity/ranking. Actual use in Workspace's local block/resource/search workflows and measured benefit are not yet evidenced.

**Candidate workload to profile:** Profile large local workspace indexing/search preparation, block-tree traversal, resource inventory and metadata processing. Reuse the existing engine or add a bounded local operation only after benchmark comparison; keep resource paths and content local.

Required outcome:
- Verify that the native module loads in the actual packaged Workspace product across Windows, macOS and Linux.
- Connect Rust to a real local workspace index/search or block/resource processing path only where measured benefit justifies it.
- Benchmark the same synthetic workspace fixtures through Rust and JavaScript and verify identical user-visible results.
- Keep native calls bounded, deterministic, input-validated and crash-safe; the JavaScript fallback must preserve all core functionality.
- Rust must never access the network, cloud resources or remote embedding providers.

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
| Rust format, Clippy, Cargo tests and Node/N-API integration tests | Not yet evidenced | Outstanding |
| Windows packaged native runtime verification | Not yet evidenced | Outstanding |
| macOS packaged native runtime verification | Not yet evidenced | Outstanding |
| Linux packaged native runtime verification | Not yet evidenced | Outstanding |

## Evidence format

Record repository, full commit SHA, build/version, OS/version/architecture, network isolation method, procedure, result, benchmark and CI/report link. Use synthetic workspace data; do not log private content, attachment names or paths.

A Rust crate or exported IPC method alone does not prove Workspace uses Rust in a real workflow.
