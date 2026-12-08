# Brightdesk Workspace printing status

**Status: Not integrated.** This document records the current implementation boundary and the work still required. It must not be read as proof that Brightdesk Workspace can submit jobs through Brightdesk-Printing.

**Checked:** 8 December 2026  
**Shared adapter:** [Brightdesk-Printing PR #6](https://github.com/conz20/Brightdesk-Printing/pull/6)  
**Suite print workspace audit:** [Brightdesk-Printing PR #10](https://github.com/conz20/Brightdesk-Printing/pull/10)  
**Tracking requirements:** [Brightdesk-Printing issue #9](https://github.com/conz20/Brightdesk-Printing/issues/9)

## What is implemented on this branch

The current Workspace source exposes PDF file export:

- `src/main.js` handles `file:pdf`, calls Electron `webContents.printToPDF()`, and saves the resulting PDF using a file-save dialog.
- `src/preload.js` exposes `exportPdf()` for that PDF-export operation.

PDF file export is not physical printer submission and is not a Brightdesk Print workspace.

## What is not implemented

The current `main` branch does not contain a printing-adapter dependency or the corresponding main/preload bridge for:

- listing configured operating-system printer queues;
- discovering network printers or pairing a selected Windows WSD printer;
- querying printer capabilities;
- opening native printer settings through Brightdesk-Printing; or
- submitting a print request through the shared adapter.

The product does not yet provide the complete shared File > Print workspace or a product-owned print preview connected to that adapter. No printing-adapter runtime test or physical-printer test is claimed.

## Required integration work

1. Select and record the exact reviewed Brightdesk-Printing adapter revision before integrating it.
2. Add sender-authorized printing IPC in the Electron main process and expose only a narrow typed API through the context-isolated preload.
3. Keep Workspace document state and rendering inside Workspace. Initially preview the selected page only, preserving supported block order and hierarchy. Do not silently print every workspace page.
4. Add the shared Brightdesk Print workspace with printer refresh/setup, supported settings, preview state and clear error handling.
5. Preserve the visible operating-system print dialog as the final confirmation step. Keep PDF export separate.
6. Add tests for queue changes, unknown capabilities, stale/failed preview, invalid page ranges, user cancellation and operating-system submission errors.
7. Validate the exact proposed revision on GitHub-hosted Windows, macOS and Linux runners as applicable.

## Safety and reporting rules

- Printer discovery is not proof that a device is a configured print queue.
- A discovered service must not be treated as printable until the operating system exposes a usable queue.
- Unknown printer capabilities must remain unknown.
- A selected queue disappearing before submission must cause a refresh/reselection prompt, not silent fallback.
- OS acceptance means only that the operating system accepted the request. It does not prove that a physical page printed.
- Physical-printer spot checks are optional extended compatibility evidence, not a software acceptance prerequisite.

Until the integration work is implemented and tested, describe Workspace as supporting **PDF export only**, not integrated printing.
