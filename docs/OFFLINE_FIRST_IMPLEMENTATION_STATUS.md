# Brightdesk Workspace — Offline-First and Rust Implementation Status

**Repository:** `Brightdesk-Workspace`  
**Scope:** This standalone application only. Brightdesk Suite is separate.  
**Current overall state:** **Not yet evidenced**.

## Ribbon and toolbar with ticks only, 2 January 2027

Branch `fix/ribbon-stays-still`.

- **What it does:** both lists of the page are about ticks. A tick shows a tab, or puts a button in the title bar. Nothing is added, removed or moved by hand, and nothing leaves its group. The ribbon also fits the window as soon as it is drawn, so the page under it does not move. Nothing here makes a request.
- **Commands and results (Linux x86_64 container, Node.js 26.15.1, Electron from package-lock):**
  - `npm test`: 675 passed, 0 failed.
  - `BRIGHTDESK_OFFLINE_E2E=1 xvfb-run -a node --test tests/settings-pages.e2e.test.js`: 1 of 1 passed, with the network off. No request was attempted.
- **Windows and macOS:** outstanding until the checks have run there.

## Ribbon and toolbar, 2 January 2027

Branch `feat/settings`.

- **What it does:** File, Options, Ribbon and toolbar lists everything on the ribbon behind arrows, with the pictures of the ribbon, and changes the small buttons in the title bar. The choices are kept on this computer. Nothing here makes a request.
- **Commands and results (Linux x86_64 container, Node.js 26.15.1, Electron from package-lock):**
  - `npm test`: 668 passed, 0 failed.
  - `BRIGHTDESK_OFFLINE_E2E=1 xvfb-run -a node --test tests/settings-pages.e2e.test.js`: 1 of 1 passed. In a real window with the network off, the list is compared with the ribbon itself, and a button is added to the title bar, moved, pressed, removed and still there after the window loads again. No request was attempted.
- **Windows and macOS:** outstanding until the checks have run there.

## Settings in one place, 2 January 2027

Branch `feat/settings`, made from `280f0c2aa831cc112d64f30ca958fc2a98f28010`.

- **What it does:** File, Options shows every setting as groups of pages, with a search. Each switch is kept on this computer. Nothing here makes a request.
- **Commands and results (Linux x86_64 container, Node.js 26.15.1, Electron from package-lock):**
  - `npm test`: 687 tests: 657 passed, 0 failed, 30 skipped.
  - `BRIGHTDESK_OFFLINE_E2E=1 xvfb-run -a node --test tests/settings-pages.e2e.test.js`: 1 of 1 passed. In a real window with the network off, every page opens, every switch is turned over and back, and search finds a setting. No request was attempted.
- **Windows and macOS:** outstanding until the checks have run there.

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

## Packaged Rust evidence, 20 December 2026

Commit `74de8f5e577c110762a74f318e3895f28b4e2547`, Node.js 26.14.0, Rust 1.101.0, Electron 45.8.0, GitHub-hosted runners.

| Build | Result | Rust inside the packaged program |
| --- | --- | --- |
| [Build linux installer](https://github.com/conz20/Brightdesk-Workspace/actions/runs/50559981347/job/156008514016) | success | Loaded and gave the right answer (linux x64) |
| [Build mac installer](https://github.com/conz20/Brightdesk-Workspace/actions/runs/50559981347/job/156008513916) | success | Loaded and gave the right answer (darwin arm64) |
| [Build win installer](https://github.com/conz20/Brightdesk-Workspace/actions/runs/50559981347/job/156008513901) | success | Loaded and gave the right answer (win32 x64) |

Benchmark on Linux x64 (two cores): Local page search: Rust 12.48x faster. Same result.

## Installed product evidence, 20 December 2026

`node scripts/verify-installer.js <win|mac|linux> <installer folder>` installs the finished installer, makes work through the product's own window with the internet cut off, ends the program without warning, opens it again, loses and regains the connection, installs again over the top, checks the work is still there, and uninstalls. Node.js 26.14.0, Electron 45.8.0.

| System | Result |
| --- | --- |
| Windows Server 2025 x64, installer, commit `02efb83`, [GitHub job 156200914238](https://github.com/conz20/Brightdesk-Workspace/actions/jobs/156200914238) | Passed |
| macOS arm64, disk image and package, commit `02efb83`, [GitHub job 156200914188](https://github.com/conz20/Brightdesk-Workspace/actions/jobs/156200914188) | Passed |
| Linux x64, deb and AppImage, commit `02efb83`, [GitHub job 156200914233](https://github.com/conz20/Brightdesk-Workspace/actions/jobs/156200914233) | Passed |
| Later merges of `main`, on Linux x64 from the source | Full test suite, required Rust and offline use passed; the installers are built and tested again in the pull request |
| macOS on Intel processors | Outstanding: GitHub's free Macs are Apple silicon; the universal build is not yet run on an Intel Mac |

The internet is replaced by a local stand-in that records every request made by the windows and by the program behind them. Nothing was requested until new fonts were asked for, and then only `raw.githubusercontent.com` was contacted. Automatic updates stay switched off until a release exists.

This check found that the program did not open at all, because of a stray bracket in `src/main.js`. Fixed and tested.

A Rust module that was cut short ended the whole program on Linux. Its length is now checked before loading, and the JavaScript version takes over. The check has unit tests here; opening the packaged program with a damaged module was done in Planner and Lists.

**Still outstanding:** upgrading from an older version (no earlier release exists, so the same version was installed again), Intel Macs, and importing and exporting files through the installed window while offline. With every network connection removed from the test computer, the full test suite passes, including a font download that drops halfway.

## Computer language detection, 27 December 2026

Branch `feat/computer-language-2026-12-27`, made from main at `f287d4f4ac0c92356840b517e430b8b0b4580cce`.

- **What it does:** the first start reads only the computer's own settings (Electron `app.getPreferredSystemLanguages()`, `app.getSystemLocale()`, `app.getLocale()` and `app.getLocaleCountryCode()`) and sets the menu, spelling, dictation and typing-font languages. No network request is made; the end-to-end check records every request the window makes that is not inside Brightdesk and expects none.
- **Offline:** the language packs, dictionaries, speech files and fonts it chooses from are all already on the computer. A font that would need a download is only named, never loaded.
- **Commands and results (Linux, Ubuntu 24.04.5 container, x86_64, Node.js 26.14.0, Electron from package-lock):**
  - `node --test tests/language-detection.test.js` — 17 of 17 passed. Without this change the file fails, because `src/language-detection.js` does not exist.
  - `npm test` — 571 tests: 548 passed, 0 failed, 23 skipped (the 4 end-to-end language checks, which need a display, and 19 that were skipped before), with #144 merged in.
  - `BRIGHTDESK_OFFLINE_E2E=1 xvfb-run -a npm run test:offline` — 5 of 5 passed, including the 4 language checks: German, Thai, Welsh and Arabic computers, with no requests outside the computer.
- **Windows and macOS:** outstanding until the Offline acceptance workflow on this pull request has run there. A test on Linux is not evidence for them.
- **Not yet done:** menus for the 59 catalogue languages that have no translation yet (marked "none yet" in the catalogue); the 33 translated menu packs are machine-made and marked as not yet checked by a native speaker; spelling for a language without a Brightdesk dictionary on Windows and Linux; dictation in languages without an offline speech model.

## Typing before the fonts are listed, 1 January 2027

Branch `fix/typing-before-fonts-2027-01-01`.

- **What went wrong:** the start-up waited for the list of fonts before it drew the work, so on a computer that is slow to list them there was nothing to type in.
- **What changed:** the language is set first, then the work is drawn, then the fonts are read. The work is not drawn again when they arrive, so typing is not interrupted.
- **Test:** `tests/slow-start.e2e.test.js` holds the list of fonts back and types meanwhile. It fails without the change and passes with it (Linux x86_64 container, Node.js 26.15.1).
- **Windows and macOS:** outstanding until the offline checks have run there with this change.

## Update checks send no identifier, 1 January 2027

- **What was wrong:** the update library adds a lasting random number for each computer to every update check, and Brightdesk Workspace did not stop it. That breaks section 4 of the contract.
- **What changed:** every computer now sends the same word. `tests/update-privacy.test.js` runs the real library and reads the headers it would send.
- **Also:** the steps for getting past a macOS security warning are gone from the install window, the installer's last screen and the README (owner's decision, 1 January 2027).
- **Checked on Linux x86_64, Node.js 26.15.1.** An installed copy, Windows and macOS: outstanding.
