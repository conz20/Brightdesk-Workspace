# Brightdesk Workspace printing status

**Status: connected to Brightdesk-Printing.** Checked on 22 December 2026.

- The Print page, the printer list, the print jobs and the PDF come from [Brightdesk-Printing](https://github.com/conz20/Brightdesk-Printing/blob/main/docs/print-page.md). The copy is in `src/vendor/brightdesk-printing/`, and `src/vendor/printing-vendored.json` records its exact commit and a SHA-256 for every file.
- `src/frame/desktop-frame.js` connects it to the desktop side. Only the main frame of the product window can ask it anything.
- `src/preload.js` gives the window named printing actions and nothing else of Electron.
- Brightdesk Workspace decides what is on the paper: the page that is open, without the window around it.
- PDF files and printed pages are made from the same paper as the preview.

## What was checked

A real job from Brightdesk Workspace went through a CUPS queue on Linux and the finished page was read back. Windows, macOS and a physical printer have not been tried yet. "Sent to the printer" means that the computer accepted the job. It does not prove that paper came out.

## Changing it

Change the shared files in Brightdesk-Printing, then run `node scripts/sync-to-product.mjs <this folder>` there. `tests/frame-print.test.js` fails when a copied file was edited here.
