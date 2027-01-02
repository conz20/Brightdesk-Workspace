# Brightdesk Workspace

> **Portfolio contract:** This repository follows the [Brightdesk Portfolio Charter](https://github.com/conz20/Brightdesk-suite/blob/main/docs/architecture/BRIGHTDESK_PORTFOLIO_CHARTER.md) alongside its repository-specific requirements.


<p align="center"><img src="assets/branding/mark.svg" width="82" height="82" alt="Brightdesk brand mark"><br><strong>brightdesk</strong></p>
<p align="center"><img src="assets/branding/icons/workspace.svg" width="112" height="112" alt="Brightdesk Workspace product icon"></p>
<p align="center"><sub>This original Brightdesk product icon is used by the standalone desktop application and its Windows, macOS and Linux installers. The application can be opened directly or launched from Brightdesk Office Suite.</sub></p>

<p align="center"><strong>Bring personal work and business projects together in one place.</strong></p>

Brightdesk Workspace opens to a Microsoft-familiar Home dashboard with recent local pages, workspace shortcuts and context-aware summaries. It supports separate Personal and Business workspace contexts. New Business workspaces include local starter pages for business overview, clients and contacts, projects, meetings and decisions, operations and procedures, goals and planning, and Resources. The Business Projects page includes a local project register for creating, editing, searching and tracking projects by status, priority and due date, with independent status and priority filters. The project register and its records are stored locally and remain available offline. The Clients and contacts page also provides a local directory for organisation names, contact people, email, phone, notes and related Business projects. The Meetings and decisions page provides local, searchable meeting and decision records with dates, attendees, agendas, notes, outcomes and follow-up actions. Business Overview summarises active projects, clients/contacts, meetings/decisions and goals, highlights outstanding project deadlines, overdue projects, procedures needing review and at-risk goals, and provides direct shortcuts to each section. The Operations and procedures page supports local procedures, policies, onboarding and reference records, including owner, status and review date. The Goals and planning page supports local objectives, categories, progress, status, target dates and measurable success criteria. Business Overview also flags overdue projects, procedures needing review and at-risk goals with direct navigation to the relevant Business area.

<p align="center"><a href="https://raw.githubusercontent.com/conz20/Brightdesk-Workspace/main/assets/previews/workspace.svg"><img src="assets/previews/workspace.svg" width="100%" alt="Brightdesk Workspace window with sample content"></a></p>

<p align="center"><sub>Select the picture to open it full size.</sub></p>

> **Drawn from the real product.** This is a vector drawing of the Brightdesk Workspace window as it was on 21 December 2026, running from source on Linux with made-up sample content. It is not a verified screenshot of an installed copy.

## Desktop implementation

This repository contains the desktop source for Brightdesk Workspace. Electron hosts the desktop interface, the product module is maintained in `src/workspace-editor.js`, and the professional visual system is loaded from `src/design-system.css`. The image above is a vector drawing of the real window.

- [Desktop interface](src/index.html)
- The ribbon always fits the window: when it is narrow, small buttons keep only their icons (their names stay as tips), then whole groups fold into one button that opens them.
- [Brightdesk Workspace feature module](src/workspace-editor.js)
- [Brightdesk visual system](src/design-system.css)
- [Interface integration tests](tests/workspace-ui-integration.test.js)
- [Shared Brightdesk Suite](https://github.com/conz20/Brightdesk-suite)

## Shared Brightdesk design standard

The product follows the [Brightdesk visual and interaction standard](https://github.com/conz20/Brightdesk-suite/blob/main/docs/BRIGHTDESK_VISUAL_STANDARD.md) for branding, icon usage, layout, responsive behaviour and accessibility.



### Live interaction motion

The shared motion stylesheet now animates the entry of the document and product workspaces, the Get apps and Languages views, and native disclosure-panel content. Product buttons use the shared timing and easing scale while preserving the existing horizontal navigation hover treatment. Update checks and downloads show a decorative loading spinner beside the live status text; presentation mode uses the shared open/close overlay and closes immediately when reduced motion is requested.

## Shared motion foundation

This product bundles the canonical Brightdesk motion stylesheet locally at `src/motion.css`, loaded after `src/design-system.css`. Existing product controls use the shared fast timing and standard easing tokens (120 ms); the shared scale also defines 180 ms and 260 ms transitions. Reusable surface, interactive-control, overlay, progress and loading-indicator primitives are available for product-owned components.

The stylesheet is packaged with the desktop product and does not load from GitHub or another network service at runtime. The `prefers-reduced-motion: reduce` setting disables the shared transitions and spinner animation. Motion does not replace keyboard focus, accessibility semantics or component-specific state handling.

## Languages

The Workspace window, with its toolbar, menus, panes, pop-up windows and File area, can be shown in 60 languages. The nine kinds of English differ only in spelling. Arabic, Hebrew, Persian and Urdu are shown right to left.

| No. | Language | No. | Language | No. | Language |
| ---: | --- | ---: | --- | ---: | --- |
| 1 | English (Australia) | 21 | French (France): Français (France) | 41 | Persian: فارسی |
| 2 | English (United States) | 22 | German (Germany): Deutsch (Deutschland) | 42 | Polish: Polski |
| 3 | English (United Kingdom) | 23 | Greek: Ελληνικά | 43 | Portuguese (Brazil): Português (Brasil) |
| 4 | English (Canada) | 24 | Gujarati: ગુજરાતી | 44 | Punjabi: ਪੰਜਾਬੀ |
| 5 | English (New Zealand) | 25 | Hausa | 45 | Romanian: Română |
| 6 | English (Ireland) | 26 | Hebrew: עברית | 46 | Russian: Русский |
| 7 | English (South Africa) | 27 | Hindi: हिन्दी | 47 | Sinhala: සිංහල |
| 8 | English (India) | 28 | Hungarian: Magyar | 48 | Slovak: Slovenčina |
| 9 | English (Singapore) | 29 | Igbo: Asụsụ Igbo | 49 | Spanish (Spain): Español (España) |
| 10 | Amharic: አማርኛ | 30 | Indonesian: Bahasa Indonesia | 50 | Swahili: Kiswahili |
| 11 | Arabic: العربية | 31 | Italian: Italiano | 51 | Swedish: Svenska |
| 12 | Bengali: বাংলা | 32 | Japanese: 日本語 | 52 | Tamil: தமிழ் |
| 13 | Burmese: မြန်မာ | 33 | Kannada: ಕನ್ನಡ | 53 | Telugu: తెలుగు |
| 14 | Chinese (Simplified): 简体中文 | 34 | Khmer: ខ្មែរ | 54 | Thai: ไทย |
| 15 | Chinese (Traditional): 繁體中文 | 35 | Korean: 한국어 | 55 | Turkish: Türkçe |
| 16 | Czech: Čeština | 36 | Malay: Bahasa Melayu | 56 | Ukrainian: Українська |
| 17 | Danish: Dansk | 37 | Malayalam: മലയാളം | 57 | Urdu: اردو |
| 18 | Dutch: Nederlands | 38 | Marathi: मराठी | 58 | Vietnamese: Tiếng Việt |
| 19 | Filipino | 39 | Nepali: नेपाली | 59 | Yoruba: Yorùbá |
| 20 | Finnish: Suomi | 40 | Norwegian: Norsk bokmål | 60 | Zulu: isiZulu |

- **Follows this computer the first time it opens.** Workspace reads the computer's own language and region (never the internet, an address or any online service) and sets four things: the menu language, the spelling language, the dictation language and a typing font for that language's writing system. Each can be changed under Help, Languages, and a choice the person makes is kept: detection never changes it again. **Use this computer's language** on the same page follows the computer once more. Somebody who already used Workspace before keeps their settings.
- When the computer's language has no menus yet, the menus are in English and the language page says so. Spelling, dictation and the font are still set where this copy has them. Dictate in this product has offline speech files for 19 languages (English, Bahasa Indonesia, Bahasa Melayu, Deutsch, Español, Français, Italiano, Nederlands, Polski, Português, Svenska, Tiếng Việt, Türkçe, Русский, Українська, ไทย, 中文, 日本語, 한국어). For any other language, dictation types English and the language page says dictation in that language is not available offline yet; the rest keeps working.
- The typing font is chosen only from fonts already on this computer, such as Noto Sans Thai, Noto Sans Arabic or Noto Sans JP. A free font that needs a download is only suggested by name; it is downloaded from the Brightdesk-Fonts catalogue only if the person chooses it.
- `src/language-catalogue.json` lists 108 languages: the ones offered by [Microsoft 365 Apps](https://learn.microsoft.com/en-us/microsoft-365-apps/deploy/overview-deploying-languages-microsoft-365-apps) (all 95) and by [Google](https://support.google.com/accounts/answer/32047?hl=en) ([Docs](https://support.google.com/docs/answer/187189?hl=en)), plus Amharic, Burmese, Khmer and seven more kinds of English, which Brightdesk added, with the writing systems a font needs for each. Menus are shown in 65 of them so far (56 translated, such as Portuguese (Portugal) using the Brazilian wording, and 9 kinds of English); the other 43 show English menus until their translations are added. The catalogue marks each translated menu as machine-made and not yet checked by a native speaker. `src/language-detection.js` makes the choices and is tested in `tests/language-detection.test.js` and, in the real window, `tests/language-detection.e2e.test.js`.
- Workspace names, pages, blocks and business records stay as you typed them, even a page called "Projects" or a heading that says "Agenda".
- Command search finds a command by its name in the chosen language and by its English name. Keyboard shortcuts are the same in every language.
- When a file cannot be opened, a plain reason is shown in the chosen language, such as that the file is damaged or incomplete.
- **Not yet read by native speakers.** The translations were written by an AI assistant. Corrections are welcome.
- The template-import words (such as "Your templates" and "Import a template…") are now in all 33 translated languages. The 18 that lacked them use the same wording as Brightdesk Database.
- Messages are translated too: the notes at the bottom of the window, update messages and the questions and notes Workspace shows in a small window, such as "Delete this content block?". A name inside a message, such as a page, a workspace, a backup file or an error from the computer, stays as it was written.
- Hover tips are translated too, including the longer button tips and the tips inside pop-up windows. A keyboard shortcut in a tip stays as it is, such as (Ctrl+Shift+F).
- The start page is translated too: every template's name, group, description and list of what is inside. The words inside pages made from a template stay as they are.
- **Menus in every language:** Delete this workspace is translated too.
- **Template search in every language:** a template is found by the words shown in the chosen language, and by its English name.
- **Clearer wording:** the label Colour now names a colour to choose in the eight languages where it meant “in colour”, and the start page calls New by its own name in Greek, Tamil and Urdu.
- The Print page, the other File pages and the Fonts window are translated too. Names of fonts and of their styles stay as they are.
- The font list, the size list and the Fonts window now open in every language. Before, they appeared only in English.
- **Still in English:** the contents of the ready-made pages and the first pages Workspace makes for you, and a few messages of the older shared screens.
- In Arabic the window runs from right to left.
- The Home page, with its templates and the start-up setting in Options, is translated too.

The words are in `src/window-words/`, one file for each language, and `src/window-words.js` shows them. The tests fail when a word, or a blank such as `{count}`, is missing.

Brightdesk Workspace is connected to [Brightdesk-Localization](https://github.com/conz20/Brightdesk-Localization), which holds the wording of every Brightdesk product. New words added here reach it each day by themselves. Corrections from translators come back with `npm run words:update`, which changes only `src/window-words/`; run `npm test` afterwards and open a pull request. This is a developer step: the installed product already contains its words and needs no internet for them.

## Fonts and text sizes

The Font and Font size boxes are drop-down lists you can scroll through or type in. Choose a font and size for each page. They are saved with the page and included in a workspace backup.

- The list holds about 2,070 free fonts: Google Fonts, Microsoft's open fonts, and fonts from SIL Global, Noto and other publishers. Fonts already on the computer appear too, including Aptos and other Microsoft fonts. Brightdesk never copies or supplies Microsoft's proprietary fonts. When a file asks for Calibri, Cambria, Arial, Times New Roman, Courier New, Georgia or Aptos and the computer does not have it, a built-in free font is drawn instead and the file keeps the name.
- Type the name of a language, in English or as its speakers write it, to see the fonts that suit it. More than 120 languages are listed.
- 160 font families are built in and work offline straight away, with at least one for every language in the list. They include free fonts with the same letter widths as Calibri, Cambria, Arial, Times New Roman, Courier New and Georgia.
- A cloud with a down arrow marks a font that is online. Choose its name to use it straight away while connected; it takes a moment to load each time. Click the cloud to download it: the cloud goes, and the font then also works offline in every Brightdesk product.
- **More fonts…** opens a larger view to preview, compare and install fonts.
- Windows that ask for a name or an answer have their normal size and spacing again. The font window no longer changes them.

The shared code in `src/vendor/brightdesk-fonts` and `src/vendor/brightdesk-type-preview` is copied from those repositories. `src/vendor/fonts-vendored.json` records the exact versions. Change it there, not here.

## Cross-platform consistency

The Windows, macOS and Linux editions use the same approved Brightdesk interface and supported product scope. Shared layout, typography, spacing, component states and navigation follow the [Brightdesk visual and interaction standard](https://github.com/conz20/Brightdesk-suite/blob/main/docs/BRIGHTDESK_VISUAL_STANDARD.md). This product's original icon and approved accent remain the same on every operating system. Only operating-system integrations such as window controls, native file dialogs, keyboard conventions and package formats may adapt to platform conventions. The font tests run on Windows, macOS and Linux for every change to the source or tests (`.github/workflows/font-checks.yml`), and each pull request shows their results. When a document names a Windows or Office font the computer does not have, such as Verdana, Segoe UI, Consolas or Meiryo, a built-in free look-alike is drawn in its place and the document keeps the name. Segoe UI is drawn with Microsoft's own open-licence Selawik, which is built in. Inconsolata, Chakra Petch, Ubuntu Sans, Ubuntu Sans Mono and the Tibetan fonts Jomolhari and Uchen from Google Fonts can now be downloaded as well. Seven more Google Fonts families can be downloaded too: Cal Sans Text UI, Google Sans Gurage, Google Sans Khmer Loopless, Google Sans Lao Loopless, Google Sans Thai Loopless, Metropolitan Line and Sistype. When no font matches what you type in the font box, it says so straight under the box. The full font browser says so too. Typing a size that is not in the size list now says so too.

| Operating system | Configured package targets |
| --- | --- |
| Windows | x64 NSIS installer (.exe) |
| macOS | Universal disk image (.dmg), package installer (.pkg) and archive (.zip) |
| Linux | x64 AppImage (.AppImage) and Debian package (.deb) |

These are configured build targets, not confirmation that a package has passed its native build, installation, upgrade and removal checks. Each operating system must pass its own release verification before its download is described as available.

**Terms and first launch:** You agree to the Brightdesk Terms and Conditions once. On Windows and macOS the installer shows them, so the product opens straight away afterwards. On Linux `installer/install-linux.sh` shows them, so the product opens straight away afterwards too. A Linux package installed without that script shows them the first time the product opens. Accept continues; declining or closing the window exits the product.

**Updates and removal:** The approved product version and feature scope must remain aligned across all operating systems. Update packages must come from the same tested release. Native installation and removal controls can differ by operating system, but the expected outcome is consistent: remove the product without silently deleting local project data. Do not claim update, upgrade or uninstall verification for an operating system until its native workflow has passed.

## The Workspace window

- Work in the Workspace window: your workspaces and pages at the side, a page with a drawn cover, and a row of buttons for adding text, headings, checklists and more.
- **Settings in one place**: **File, Options** shows every setting as groups of pages with a picture, and **Search settings** finds any of them by its name in your language or in English. Cmd+comma on a Mac and Ctrl+comma on Windows and Linux open it too.
- **Ribbon and toolbar**: under File, Options, **Ribbon** shows everything on the ribbon. An arrow opens each group, and every button has the same picture as on the ribbon. **Quick Access Toolbar** adds up to 12 buttons of the ribbon to the small ones in the title bar, and can move or remove them. The three dots in the title bar go straight there. The choices are kept on this computer.
- Turn AutoSave on or off at the top left. When it is off, changes wait for Save, the title bar shows "Not saved", and closing asks whether to save.
- Undo and Redo take back any change, one step at a time.
- Dictate in 19 languages into any text box, and choose the language in the dictation bar. Speech becomes text on this computer, with no internet, and no sound is kept. Accuracy differs between languages. If unclear sound makes the speech files repeat themselves, the repeat is typed once.
- Use File for New, Info, Save, Print, Share, Export and Options.
- **Templates with real pictures**: 15 ready-made pages with a cover and working parts (among them a project hub, meeting notes, a brainstorm with votes, a team board, a decision paper, a team handbook, a trip plan, goals and habits, a study plan and an event plan) on the Home and New pages. Search or choose a group, look at a large picture, then press Create. The pictures are taken from Brightdesk Workspace itself, in light and dark, so they show what opens. They come with the product and work offline. Some carry words or figures from ArtCraft's open-source WordCraft, under the MIT licence; `THIRD_PARTY_NOTICES.md` has the credit.
- **Opens on Home, like Word**: the window starts on the Home page, with a blank file, the template pictures and recent work. Back or Esc goes straight to your work, and File > Options > Start up turns this off. The Save button on the Save as page looks the same before and after Print was opened. A new page has the cursor in its name, also when you choose it while the window is still starting. `tests/start-on-home.test.js`, `tests/save-button-look.test.js` and `tests/start-typing.e2e.test.js` cover it.
- **The empty file on top, with a real picture**: like Word, the empty file sits on its own "Start new" row above the templates on Home and New, as a large card with a picture of what opens, taken from the product itself in light and dark. `npm run templates:pictures blank` takes it again. A new workspace has its own picture beside it.
- **Light pictures, templates that follow your mode**: the template pictures you click on are always the light version, in light and dark mode alike. Once opened, a template follows your mode, so in dark mode it shows dark.
- **Your own templates**: import a template downloaded from Microsoft, Google, Canva or any other site (.docx, .dotx, .docm or .dotm). It is checked first: the file must really be what its name says, nothing inside may try to escape the file or swell to a huge size, and files holding programs are refused. Macros, ActiveX controls and objects from other programs are removed, and links that would fetch something are dropped. The computer's own virus scanner checks it too where one can be used (Microsoft Defender on Windows, ClamAV on Linux; macOS has none a program can call). A file that fails is moved to a quarantine folder and never opened. Imported templates appear under **Your templates** on the New page with a preview, open as new work and can be removed. They are kept in this product's user-data folder (`Templates/Imported`), apart from the built-in templates, so updates and reinstalling leave them in place, and they work offline. **Find templates online** opens template websites in your web browser; Brightdesk downloads nothing itself. Every installer build checks that an imported template is still there after installing again, after uninstalling and after installing fresh, on Windows, macOS and Linux. The reasons for refusing or changing a template are shown in every language Brightdesk speaks.
- Print from File or with Ctrl+P. Choose the printer, copies, pages, one or both sides, collating, direction, paper size, margins, pages per sheet and colour, with a preview of the real paper. Choose Save as PDF instead of a printer to keep a file.
- **Help with printing**, next to the Print button, explains the Print page and what to do when a printer is paused, offline or not taking jobs. It works offline and in every language of the window. A PDF that is saved from the Print page replaces an older one only when it is complete.
- **Print waits for your printer.** While the computer is still looking for its printers, the printer box shows … and Print waits, so a slow computer no longer offers Save as PDF first. The answer, such as Sent to the printer, stays on the page.
- **Print choices you can see.** Each choice on the Print page has a small picture of what it does, in light and dark mode. The printer shows whether it is ready, paused or offline, a small i opens the help, and − and + change the size of the preview.
- The Print page starts with the default printer of the computer and says when a printer is paused or offline. It leaves out colour or two-sided printing when the printer has said it cannot do them, takes margins of your own in centimetres, and opens the printer settings of the computer to add a printer. What comes out of the printer is the same paper as the preview.
- Print the open page, or the whole workspace with each page on new paper. The preview can also fit its width. A printer that refuses jobs is named, nothing is said to be sent to it, and a job for a paused or offline printer is said to wait. The state under the printer's name follows the printer after each job, and a printer that is gone says "Not found".
- **Keyboard shortcuts** to turn a line into a heading, list, checklist, quote or table, and to move, copy or delete it, with the whole list under F1.
- **Letters for every ribbon button** on Windows and Linux: press Alt to see a letter over each tab, then press the letters shown to use a button without the mouse. Esc goes back a step and Alt puts them away.
- **More keyboard shortcuts**: callouts, dividers, the line above or below and email the page, F12 for Save as or export, Ctrl+W to close, and Alt+` to start dictation.
- Email your work as text, or save a PDF to attach. Workspace opens your own email program; you choose who it goes to and press Send.
- Choose Light, Dark or Match my computer. The same design is used on Windows, macOS and Linux.
- **Pages inside pages**: use the plus beside a page at the side, or choose Inside when you make one. Drag a page into another, or use Move. The way back is shown above the title. Deleting a page keeps the pages inside it.
- **Right-click a page at the side** for Open, New page inside, Rename this page…, Move this page into and Delete this page. Rename and Delete open that page first and then work as their buttons do; Delete asks first.
- **Mentions**: type @ anywhere in a line to mention a page, a person or a date. Click a page's name to open it. Renaming a page renames its mentions, and every page shows where it is mentioned.
- **Pictures**: choose, paste or drop PNG, JPEG, GIF and WebP pictures of up to 25 MB, with a caption and four sizes. Large photographs are made smaller. Pictures stay on this device and are included in backups, which can now be up to 200 MB.
- **Voting tables**: ideas with what speaks for and against them, and one vote for each person. The leading idea is marked.
- **Progress trackers**: tasks with a person, a date and how far they are, and a bar that fills up.
- **Boards**: columns of cards on the page. Drag cards between columns or move them with their arrows.
- **Code**: a box for code in eighteen languages, with coloured words and a Copy button. Type ``` and a space to start one.
- **Folding sections**: fold the lines under a heading away, one section at a time or all of them.
- **Table of contents**: lists the headings of the page and follows them. Click one to go there.
- **Emojis**: more than 1,900, with a search. Use the Emoji button, or type a colon and the start of a name, such as :cake. They are drawn by the fonts of your computer, so they look different on Windows, macOS and Linux.
- **Favourites**: mark a page with the star above its title and it is listed at the top of the side.
- **Find in this page** with Ctrl+F (Command+F on a Mac). Every place is marked, also in tables, and a folded section opens by itself.
- **Pages that link here**: under each page, with the line that mentions it. Click the line to go to it.
- **One piece on several pages**: use the link button beside a line, table, checklist or board to show it on another page as well. A change on one page changes all of them. Comments stay with their own page.
- **Tables that sort, filter and calculate**: use the arrow beside a heading to sort, choose which rows to show, or add a total. Start a cell with = to calculate, for example =[Price]*[Amount] with the names of the columns, or =B2*C2.
- **Page icons and covers**: an emoji as the icon, and one of ten covers, a photo of your own, or none. Photos stay on this device and are included in backups.
- **Comments** on any line, with answers, in a pane beside the page. Settled comments are put away and can be opened again. Comments stay on this device and are included in backups.
- Type / at the start of a line to add a heading, list, checklist, table, callout, quote or divider. Keep typing to narrow the choices.
- Press Enter to start the next line, and Shift+Enter for a new line in the same block. Type # , - , 1. , > , [] or --- and a space at the start of a line as a quick way to choose a block.
- Add tables to a page. Use the plus buttons for another row or column, or press Tab in the last cell for another row. Tables are kept in backups.

The print preview uses PDF.js 6.5.438 from Mozilla (Apache License 2.0), kept in `src/frame/pdfjs/` with its licence. The Print page is the shared one of [Brightdesk-Printing](https://github.com/conz20/Brightdesk-Printing/blob/main/docs/print-page.md), copied into `src/vendor/brightdesk-printing/` and never edited here. On 22 December 2026 real jobs were printed through a Linux print queue and the finished pages were compared with the preview. It has not been tried on Windows or macOS or on a physical printer yet.

The names of the emojis come from emojibase-data 18.0.0 by Miles Johnson (MIT License), kept in `src/vendor/emoji/` with its licence. No font is added for them.

`src/frame/` holds the window shared by the Brightdesk products, and `src/workspace-window.js` holds the parts that belong to Workspace. Dictation uses `sherpa-onnx` 2.0.4 and the Moonshine Tiny English model, a Thai Zipformer model for Thai, and the multilingual Whisper base model for 17 other languages, which `scripts/prepare-speech-model.js` fetches and checks when Workspace is packaged; Workspace itself never downloads them. On the three real Thai recordings supplied with the Thai model, it got 14% of characters wrong and Whisper base got 78% wrong. That is a small test, and those recordings may favour the Thai model. Dictation has been checked on Linux only, with a recording played through a pretend microphone. Real microphones, Windows, macOS and Australian accents are still to be tested.

If Workspace's own speech files cannot start, Brightdesk Voice takes over for English. It runs the Moonshine model in its own native host, which the installer carries in `native-host/dictation`, and hears the microphone itself, on this computer. `src/frame/speech-backup.js` decides when Voice may help: only for English, and not when the microphone is missing or not allowed. Copies without that folder, such as Intel Macs, keep Workspace's own dictation only. Voice dictation was checked in Brightdesk Voice's own CI on Linux, Windows x64 and Apple Silicon macOS with synthetic speech; it has not been tried inside an installed Workspace yet.

## Keyboard shortcuts

Press F1 (Fn+F1 on a Mac) to see this list while you work.

| What it does | Mac | Windows | Linux |
| --- | --- | --- | --- |
| **This line** |  |  |  |
| Heading | Cmd+Option+1 | Ctrl+Alt+1 | Ctrl+Alt+1 |
| Checklist | Cmd+1 | Ctrl+1 | Ctrl+1 |
| Bulleted list | Cmd+. | Ctrl+. | Ctrl+. |
| Numbered list | Cmd+/ | Ctrl+/ | Ctrl+/ |
| Text | Cmd+Option+0 | Ctrl+Alt+0 | Ctrl+Alt+0 |
| Quote | Cmd+Option+Q | Ctrl+Alt+Q | Ctrl+Alt+Q |
| Table | Cmd+Option+T | Ctrl+Alt+T | Ctrl+Alt+T |
| Callout | Cmd+Option+C | Ctrl+Alt+C | Ctrl+Alt+C |
| Divider | Cmd+Option+D \* | Ctrl+Alt+D | Ctrl+Alt+D |
| Voting table | Cmd+Option+V | Ctrl+Alt+V | Ctrl+Alt+V |
| Progress tracker | Cmd+Option+P | Ctrl+Alt+P | Ctrl+Alt+P |
| Board | Cmd+Option+B | Ctrl+Alt+B | Ctrl+Alt+B |
| Code | Cmd+Option+K | Ctrl+Alt+K | Ctrl+Alt+K |
| Table of contents | Cmd+Option+O | Ctrl+Alt+O | Ctrl+Alt+O |
| Emoji | Cmd+Option+E | Ctrl+Alt+E | Ctrl+Alt+E |
| Comment on this line | Cmd+Option+M | Ctrl+Alt+M | Ctrl+Alt+M |
| Fold or open this section | Cmd+Option+F | Ctrl+Alt+F | Ctrl+Alt+F |
| Go to the line below | Cmd+Down | Ctrl+Down | Ctrl+Down |
| Go to the line above | Cmd+Up | Ctrl+Up | Ctrl+Up |
| Move this line up | Option+Shift+Up | Alt+Shift+Up | Alt+Shift+Up |
| Move this line down | Option+Shift+Down | Alt+Shift+Down | Alt+Shift+Down |
| Copy this line | Cmd+D | Ctrl+D | Ctrl+D |
| Delete this line | Cmd+Shift+Delete | Ctrl+Shift+Backspace | Ctrl+Shift+Backspace |
| New line below | Return | Enter | Enter |
| **Signs to start a line** |  |  |  |
| Choose what to add | / | / | / |
| Mention a page, a person or a date, anywhere in a line | @ | @ | @ |
| An emoji by its name, anywhere in a line | : | : | : |
| Heading, then a space | \# | \# | \# |
| Bulleted list, then a space | - | - | - |
| Numbered list, then a space | 1. | 1. | 1. |
| Checklist, then a space | \[\] | \[\] | \[\] |
| Quote, then a space | \> | \> | \> |
| Divider, then a space | --- | --- | --- |
| Code, then a space | \`\`\` | \`\`\` | \`\`\` |
| **Pages** |  |  |  |
| New page | Cmd+N | Ctrl+N | Ctrl+N |
| New page inside this page | Cmd+Option+N | Ctrl+Alt+N | Ctrl+Alt+N |
| New workspace | Cmd+Shift+N | Ctrl+Shift+N | Ctrl+Shift+N |
| Find in this page | Cmd+F | Ctrl+F | Ctrl+F |
| Add this page to the favourites, or take it out | Cmd+Option+S | Ctrl+Alt+S | Ctrl+Alt+S |
| Rename this page | Fn+F2 | F2 | F2 |
| Email as text | Cmd+Shift+E | Ctrl+Shift+E | Ctrl+Shift+E |
| **Everywhere** |  |  |  |
| Save | Cmd+S | Ctrl+S | Ctrl+S |
| Open a file | Cmd+O | Ctrl+O | Ctrl+O |
| Print | Cmd+P | Ctrl+P | Ctrl+P |
| Options | Cmd+, | Ctrl+, | Ctrl+, |
| Undo | Cmd+Z | Ctrl+Z | Ctrl+Z |
| Redo | Cmd+Y | Ctrl+Y | Ctrl+Y |
| Cut | Cmd+X | Ctrl+X | Ctrl+X |
| Copy | Cmd+C | Ctrl+C | Ctrl+C |
| Paste | Cmd+V | Ctrl+V | Ctrl+V |
| Search for a command | Option+Q | Alt+Q | Alt+Q |
| Show or hide the ribbon | Cmd+Fn+F1 | Ctrl+F1 | Ctrl+F1 |
| Move to the next part of the window | Fn+F6 | F6 | F6 |
| Move to the previous part of the window | Shift+Fn+F6 | Shift+F6 | Shift+F6 |
| Save as, or export | Fn+F12 | F12 | F12 |
| Close the window | Cmd+W | Ctrl+W | Ctrl+W |
| Start or stop dictation | Option+\` | Alt+\` | Alt+\` |
| Show this list | Fn+F1 | F1 | F1 |
| Open File | No shortcut | Alt+F | Alt+F |

\* macOS normally uses these keys itself. To use them here, turn off the macOS one in System Settings > Keyboard > Keyboard Shortcuts.

Some Linux desktops also keep a few Alt and Ctrl+Alt keys for themselves. You can change those in the settings of the desktop.

## Current first-use workflows

- Create, rename and delete local workspaces; switching, creating or deleting a workspace clears the previous workspace's project search and filters.
- Open a Home dashboard with recent pages, workspace summaries and quick actions for the selected Personal or Business context.
- Open every Business area directly from Business Home: Overview, Projects, Clients and contacts, Meetings and decisions, Operations and procedures, Goals and planning, and Resources.
- Switch between separate Personal and Business contexts; new Business workspaces start with local overview, clients, projects, meetings, operations and goals pages.
- Switching from a Personal page to Business no longer stops with an error. The previous page's lines can still be in the window for a moment; they are now left alone until the new page is drawn (`tests/workspace-arrange-stale-block.test.js`).
- Create, edit, search and delete local Business project records with progress status, priority and due dates.
- Manage a local Business client and contact directory, including contact details, notes and related project links.
- Record and search local Business meetings and decisions, including agendas, attendees, outcomes and follow-up actions.
- Maintain local procedures, policies, onboarding and reference records with owners, statuses and review dates.
- Create and track local Business goals with progress, target dates, status and measurable success criteria.
- Add local Business file references, categorise them, link them to projects and open the original file with its normal desktop application. Removing a reference never deletes the source file.
- Upgrade older Business workspaces with a Resources page while preserving existing pages, records and local files.
- Create, rename and delete pages within a workspace, using an in-app dialog with blank, project brief, meeting notes, decision record, procedure and personal plan templates. Workspace and page renaming use accessible in-app dialogs as well.
- Start pages from local templates, then add, edit, delete and reorder paragraph, heading, bullet, callout, divider and checklist blocks.
- Add, edit, complete and remove checklist items.
- Search page titles and block content.
- Keep workspaces and pages saved on this device.
- Choose a font family for each page from the approved bundled families or locally installed Aptos family. The choice is saved with that page and applied to its title and content blocks.

The Workspace Home dashboard provides context-aware summaries, recent pages and quick actions for Personal and Business. The `.bdworkspace` backup file is a local, unencrypted data file and should be stored securely. The Home view can save all Personal and Business records to a versioned local `.bdworkspace` backup and restore them as additional copies without replacing existing workspaces. Backups exclude absolute paths and private resource-registry details; they keep resource labels and opaque references, not the original linked files. On another device, choose the original files again to reconnect those references. Business Overview highlights overdue projects, procedures needing review and at-risk goals. Business Resources supports adding, editing, searching, opening and removing approved local document, spreadsheet, presentation, text, PDF, image, audio and video references up to 100 MB each. Resource records store opaque IDs and safe display metadata only; original file paths stay in a private local registry. References can be linked to Business projects, and removing a reference never deletes the source file. Workspace does not convert PDF files.

Aptos is local-system only. Aptos font files are not bundled or installed by Brightdesk; selections work only when the corresponding licensed family is already installed on the device.

**Not included in this first version:** Live collaboration, shared workspaces, telling people that they were mentioned, accounts, cloud sync, permissions, external integrations and connected multi-user components.

## Implementation status

**Desktop source is committed to `main`.** This repository includes an Electron desktop shell, product modules, the shared visual system, Rust engine integration, build scripts and automated interface tests. The interface design image is not a screenshot from a running build. A platform desktop installer should only be described as ready after its build and verification checks pass.

## Design brief

See [docs/DESIGN_BRIEF.md](docs/DESIGN_BRIEF.md) for the screen designs, navigation and acceptance targets.

## Related project

[Brightdesk Office Suite](https://github.com/conz20/Brightdesk-suite)
## Documentation freshness

The root README is maintained alongside the product, not as an end-of-project task. Every pull request that changes application code, tests, UI, design assets, screenshots, icons, configuration, dependencies, packaging, or build/release workflows must also update this README in the same pull request. Keep feature status, screenshots and visual references, application icons, setup/build instructions, platform compatibility, and repository links aligned with the latest verified implementation. Describe planned or untested functionality as planned, never as completed. The **README freshness** GitHub Actions check requires a root `README.md` update whenever a pull request or direct push to `main` changes a non-Markdown file; a passing check confirms inclusion, while reviewers remain responsible for checking factual accuracy and current visuals. Dependabot pull requests that only change dependency and workflow files (`package.json`, `package-lock.json`, `Cargo.toml`, `Cargo.lock` and `.github/workflows`) are let through, because Dependabot cannot edit this README; anything else added to them still needs a README update.


## Customer network policy

Once installed, this product uses the internet for two things: to check for, download and install official Brightdesk updates, and to load or download a free font marked with a cloud and arrow when you choose it or open your own work that uses it. Fonts come from the publisher's public files, no account is needed, and nothing you write is sent. The product does not provide separate in-product installer downloads, customer accounts, passwords, profiles, subscriptions, cloud storage or online services. Normal product work remains local and available offline. Initial installer distribution takes place outside the running product. Spelling checks run locally. Already-installed, integrity-verified dictionaries remain available offline. Entries that are not included in this build are catalogue information only and cannot be downloaded in-product. Future dictionary pack discovery, download and updates must use verified official Brightdesk resources; automatic hybrid fallback and the complete pack catalogue are still pending for this product.

## GitHub-hosted CI

Product quality checks run on GitHub-hosted Ubuntu. The README freshness check also runs on a GitHub-hosted runner. These workflows do not require a self-hosted runner, the owner's MacBook or another personal computer. Cross-platform installer builds remain separate and must be verified on the corresponding GitHub-hosted Windows, macOS and Linux runners before platform support is claimed.


## Installer and platform verification

The product build configuration defines desktop packages for all three supported operating systems:

- **Windows:** NSIS installer (.exe).
- **macOS:** DMG, PKG and ZIP packages.
- **Linux:** AppImage and Debian package (.deb).

GitHub build downloads are named `Brightdesk-Workspace-win`, `Brightdesk-Workspace-mac` and `Brightdesk-Workspace-linux`. A test checks that the internal build key never appears in these names.

The private installer smoke-test scripts are shared verification tooling. Their regression tests check that a test run uses product-specific names and unique temporary locations, refuses to overwrite an existing macOS installation or package receipt, and does not remove a pre-existing Linux package. These source and regression checks are not proof that a native installer has been executed on each operating system.

A platform is complete only after the matching current-version artifacts and SHA-256 records are verified, followed by actual install, first launch, upgrade, repair, uninstall and user-data-preservation checks on that platform. Wine compatibility checks must not be described as native Windows certification. No unverified platform is described as release-ready.


### Brightdesk Workspace on a Mac

The Mac installers are offered to customers once Apple has approved them and one has opened with no warning on a real Mac. Nobody is asked to change a security setting. macOS asks once for the microphone the first time you dictate. The last screen of the Mac installer appears in the language your Mac uses; any language Brightdesk Workspace does not offer shows English.

A check for updates sends nothing about you, your work or your computer: `tests/update-privacy.test.js` checks this.

## Shared offline JSON storage

This product bundles the Brightdesk Common-Libs JSON storage helper locally at `src/vendor/brightdesk-common-libs/json-storage.js`. Existing `brightdesk-docs-v3` and `brightdesk-app-setup-v1` storage keys are retained, and the older `brightdesk-docs-v2` key remains readable as a fallback without being deleted. Exact upstream source provenance is recorded in `src/vendor/brightdesk-common-libs/UPSTREAM.json`.

The helper loads from the installed product before `src/app.js`. It does not download from GitHub, a package registry or another network service at runtime. Normal local documents and settings continue to work offline.

## Application identity

The Electron main process validates the configured product ID against the shared ten-product catalogue exported by `src/desktop-downloads.js`. The startup import is covered by `tests/main-product-catalog.test.js`, which guards the approved product list so unsupported IDs cannot enter the product launch path.

## Build toolchains

This Workspace repository uses Node.js **26.15.1 LTS** and Rust **1.101.0** for development, CI and release preparation. Its developer bootstrap also uses Node.js 26.15.1 as the explicit fallback when the package engine field is unavailable. These pins match the Brightdesk Suite and are checked by the product's runtime and native-engine tests. Cargo dependency updates are included in the weekly dependency review. Customer functionality remains local-first; these developer toolchain versions are not separate runtime installation requirements for customers.

The standalone app repository seed generator uses the same Node.js 26.15.1 pin, and its test checks the generated README, installer guide, release workflow and private runner so new product repositories cannot inherit an older runtime or the wrong product name.


### App folder tests and build output

The app folder script and its tests copy the repository into ten folders. They leave out `rust/target` and the built `native/*.node`, which git never keeps. After `npm run rust:check` the Rust build folder is about 270 MB, and copying it ten times made the same tests run past the 15-minute CI limit in Brightdesk Sheets on 28 December 2026.

## Local image preview fallbacks

App Centre preview cards now use a shared Brightdesk placeholder when a local preview image cannot be loaded. The browser component, stylesheet and eight original SVG placeholder files are bundled locally under `src/vendor/brightdesk-design-system/`; they do not use a CDN, remote image service or runtime network request. The `UPSTREAM.json` file records the exact Design System source commit and file hashes. The fallback is for unavailable preview media and is not a verified product screenshot.

## Current desktop runtime

The desktop application uses Electron **45.8.3** (stable) and electron-builder **26.18.1**. Development and CI use Node.js **26.15.1 LTS**; repositories with the shared native engine also use Rust **1.101.0**. Electron bundles Node.js **24.24.0** internally, separate from the development runtime. Customers do not need Node.js or Rust installed to use the desktop application. Word import previews use Mammoth **1.13.1**. Word export uses the docx library **9.18.0**.

## Desktop installer workflow

The repository has a separate, owner-requested installer workflow for Brightdesk Workspace. The normal product quality workflow remains responsible for pull-request and main-branch quality checks. The installer workflow starts only when the repository owner dispatches it from `main` with `build_installers=true`. The default is `false` and skips every job. It runs quality checks on GitHub-hosted Ubuntu before any explicitly requested Windows, macOS and Linux build.

The macOS installer is universal: it runs on Apple-chip and Intel Macs. After the installer matrix, a GitHub-hosted Intel Mac (`macos-15-intel`) takes the same macOS installer, checks that its Rust native engine loads there, and installs it, uses it without internet, installs it again and uninstalls it. Each installer also gets a SHA-256 checksum: it is written and checked on the machine that built it, checked again on the Intel Mac, and checked once more before an approved release, which then attaches only the installers and one `SHA256SUMS.txt` file.

A change merged into `main` never cancels an installer build started by hand: each kind of start (push, pull request, manual) waits in its own lane, and `tests/installer-build-lane.test.js` checks this.

Installer files are retained as GitHub Actions artifacts for review. They are not automatically published as customer downloads. Publishing is a separate owner-only action, restricted to an explicit approval from the `main` branch after all platform builds and verification checks pass.

See [the desktop installer guide](docs/DESKTOP-INSTALLERS.md) for product-specific build and verification commands. Build configuration does not prove that installers have already been built, installed, upgraded or removed successfully. The workflow does not request a self-hosted runner or personal computer.

The test job of `desktop-installers.yml` installs the locked dependencies with `npm ci` before its Rust checks and tests. Before 28 December 2026 it skipped that step, so its tests stopped at missing packages and no installer was built. `tests/workflow-dependency-install.test.js` now checks that every workflow job installs the dependencies before it runs the tests.


## Imported Microsoft source code

This repository preserves selected original source files from Microsoft's MIT-licensed Fluent UI Web Components library under `src/vendor/microsoft/fluentui-web-components/`. They are being held for engineering review and are not yet loaded by the Brightdesk runtime. Before use, the complete FAST and Fluent UI dependency set must be bundled locally, Brightdesk styling and accessibility reviewed, and product tests passed. See [the Microsoft source import map](docs/MICROSOFT_SOURCE_IMPORT_MAP.md).

Brightdesk is an independent product; these source imports do not imply Microsoft affiliation.


## Offline font families

Brightdesk Workspace keeps eight of its offline font families in its own files: Inter, Roboto, Open Sans, IBM Plex Sans, Playfair Display, Carter One, Archivo and Geist Mono. Original font files and full OFL 1.1 notices are stored under `src/assets/fonts/` and `src/licenses/fonts/`. Shared `src/fonts.css` exposes local family variables and utility classes. Aptos is a local-system reference only; Brightdesk does not redistribute or bundle Aptos font files.

## Brightdesk Suite launch registration

The standalone installer uses the native identifiers expected by Brightdesk Suite: macOS bundle ID: `org.brightdesk.loop`, Windows Start Menu shortcut `Programs/Brightdesk/Brightdesk Workspace.lnk`, and Linux desktop entry `org.brightdesk.loop.desktop`. Native installation and open/close verification is still required on each operating system; configuration alone does not prove an installed application is registered correctly.

## Installer build script

`scripts/build-app.js` starts electron-builder's own CLI with the running Node.js binary rather than `npx` through a shell, so installer builds on Windows also work from folders whose paths contain spaces or shell characters. `tests/build-app-invocation.test.js` covers this.

The installer builder uses `tar` 8.2.3, which fixes the high-severity `tar` notices of December 2026, including those published late in the month. `tar` is a build tool only and is not part of the installed app.

Saving and exporting never write into the old file. `src/safe-save.js` writes a complete new file beside it, flushes it to the disk and only then gives it the old file's name, so a save that stops half-way leaves the last saved file whole.

### Page start-up check

`tests/page-startup.test.js` loads every page script from `src/index.html` together, the way the window does, and fails if one script stops another from loading, if a script looks up an element the page lacks, or if the Forms workspace markup is left unclosed. The shared service scripts now keep their names out of the global scope, so the Forms, Planner, Database and Workspace modules all load.

### Spelling dictionaries and the network

On Windows and Linux, Electron's built-in spell checker used to download dictionaries from a Google server when the program opened. `src/spellcheck-network.js` stops that. English word lists (Australia, Canada, United Kingdom and United States) come with Brightdesk Workspace in `src/spelling/` instead, and `src/bundled-spelling.js` puts them where the checker looks. Spelling follows the English of the computer. Windows uses its own list where it has one. macOS uses its own spell checker.

Wrong words are underlined in red while somebody types. A right click in a text box offers up to five corrections, with Cut, Copy and Paste (`src/spelling-menu.js`). There is no "add to dictionary" yet. There are also lists for French, German, Spanish, Italian, Russian, Turkish, Dutch, Swedish, Greek, Persian, Hebrew, Romanian, Danish, Czech, Indonesian, Korean, Norwegian, Polish, Brazilian Portuguese, Slovak, Ukrainian and Vietnamese. Windows checks other languages where it has them. Linux does not. `tests/spelling.e2e.test.js` checks this in the real program, with the offline checks.

The word lists are the files Electron publishes with version 45.8.3 (`src/spelling/files.json` has their SHA-256). The English ones are made from SCOWL. Their licences are beside them.

The lists for French, Italian, Russian, Dutch, Swedish, Persian and Romanian are also the files Electron publishes. Those for German, Spanish, Turkish, Greek, Hebrew and Danish are made from the makers' own files with Chromium's converter, and so are those for Czech, Indonesian, Korean, Norwegian, Polish, Brazilian Portuguese, Slovak, Ukrainian and Vietnamese, from the packages of Ubuntu 24.04. `src/spelling/more-languages.json` has their SHA-256 and licences, `README-more-languages.txt` has the notes of their makers, and the source files are in Brightdesk-Localization. `src/more-spelling.js` puts a list where the checker looks when its language is chosen.

Arabic, Filipino, Finnish, Hungarian, Malay and Urdu are checked by `src/own-spelling.js` on Windows and Linux, because the built-in checker has no good list for them. It runs Hunspell, the engine LibreOffice and Firefox use, in a thread of its own on this computer. `src/own-spelling/` has the engine, the lists and their licences, and each file's SHA-256 is checked before use. With these, 37 of the 60 languages have spelling.

### Saved work after a sudden stop

`src/storage-durability.js` writes saved work to disk every second. Before this, work shown as saved could be lost if the program was forced to stop within a few seconds. Changes from the last second or so can still be lost.

### Linux installer names

Linux builds are named `…-x86_64.AppImage` and `…-amd64.deb`. The installer check and the in-product download expected `x64`, which is never produced, so the check failed and the download address was wrong. Both now use the real names.

### A window that stops

If the Workspace window stops working, `src/frame/window-recovery.js` says so and offers **Restart** and **Close**. Before this, the window stayed blank without a word. Restart opens the window again with the saved work. Changes that had not been saved, with AutoSave off, may be lost, and the message says so. After three stops within two minutes, it also says what else to try. The message is in the language chosen for the menus, and in English if those words cannot be read. Nothing is sent anywhere.

`tests/window-recovery.e2e.test.js` stops the real window by force and looks for the saved work afterwards. It runs with the offline acceptance tests.

When a save fails, closing the window says so and keeps it open until the work is saved or the person chooses otherwise. The question is in the language chosen for the menus.

Saved work that cannot be read is never written over. Brightdesk Workspace keeps the damaged copy on this computer, starts without it, says so in the chosen language and offers to save the copy as a file. The next damaged copy takes its place.
### Long pages

A page with many blocks stays quick to change: Workspace finds the blocks once for each drawing. `npm run test:offline` checks this in the real window with 500 blocks.

### Language files after an update

The program used to refuse to start when the language file on the computer differed from its own, which every update with new wording would have caused. `src/language-pack-store.js` now replaces that file with the copy inside the program. A changed file is never used.

The English wording says "products" instead of "apps", like the other Brightdesk products. Translations have not changed.

### Building the Linux installer

The installer includes the Brightdesk Voice engine, which is compiled during the build. On Linux that needs the ALSA sound headers: `sudo apt-get install pkg-config libasound2-dev`. The installer workflows now install them first. They are needed only to build the installer, not to use it.

### Mac install window and Linux software centres

The `.dmg` opens a window in the colours of the Brightdesk Workspace icon. `scripts/make-mac-window.js` draws only the background, from `installer/mac-window/layout.js`; the icon in the window is the product's own. The window still needs to be looked at on a real Mac.

`installer/linux/org.brightdesk.loop.metainfo.xml` is what Linux software centres show about Brightdesk Workspace. The `.deb` puts it in place. Screenshots and the release date are added when the first version is published.

### Installer icon

The Windows, macOS and Linux installers use the icon files in `installer/icons/`, made from `assets/branding/icons/workspace.svg`. Sizes up to 48 pixels use a simpler drawing, so the icon stays clear on a taskbar. The finished installers still need to be looked at on a real Windows, macOS and Linux computer. The small Brightdesk logo, `assets/branding/mark.svg`, matches the new Brightdesk Office Suite icon: the same four panels on a deep ink tile. The 16 and 32 pixel Mac icons are stored in macOS's classic colour and mask form, because macOS can misread PNG pictures at those sizes. `tests/installer-icon.test.js` checks this, and the daily Mac job asks macOS itself to open every size.

### Recent work

The Files page of the Brightdesk Suite lists what was worked on last. For that, `src/recent-work.js` keeps the title and the time of up to 20 changed pieces of work in the folder `Brightdesk Recent Work`, beside this program's own data folder. The work itself is not copied and nothing leaves the computer. Deleted work is taken off the list. A changed Business record, such as a goal or a client, counts as work on its page.

Opening the program while it is already open now shows the open window. Two copies at once could not both save their work.

### Words in every language

The messages about saving, the keyboard shortcuts and dictation are shown in every menu language. They were written by an AI assistant and have not been checked by native speakers. `tests/shared-phrases.test.js` checks that no language lacks one.

### Readable text

The number of Business records, the message of an empty Business list and the hint in an empty box follow the colours of the window, so they can be read in light and dark mode (a contrast of at least 4.5 to 1). `tests/workspace-readable-text.test.js` checks this.

### Mac microphone permission

A signed Mac build blocks the microphone unless the installer declares it. `installer/entitlements.mac.plist` now does, so dictation and local voice conversion can ask for permission once the installers are signed. This has not been tested in a signed build, because signing credentials are not set up yet.

## Local voice conversion

Brightdesk Workspace opens the shared Brightdesk Voice conversion manager from its own Electron shell. The manager imports compatible local VFRM model packages, records the user's licence and source-voice permission confirmations on this device, selects input/output devices, and starts or stops the native local conversion session. Dictation remains a separate speech-to-text feature.

The installer builds the pinned local RVC CPU host and matching oneDNN THREADPOOL runtime and packages them as native resources alongside the existing Workspace native engine. No model weights or voice samples are bundled. Imported model assets have their own licences and consent requirements.

**Rollout status:** part of the current source, not yet in a released installer. Automated checks build the installers with the Voice engine inside on Windows x64, macOS universal and Linux x64. Converting a real voice with a licensed model, microphone and speakers has not been tested yet.

## Customer-controlled updates

Workspace can check for official Brightdesk updates when an internet connection is available. A detected update is **not** downloaded or installed automatically. Choose **Download update** to start the download, then choose **Restart to install** when you are ready. Update checks and downloads are optional and do not gate normal local work in Workspace.

## Local Rust engine

Search first runs in JavaScript. For very large workspaces (at least 100 pages and 5 MiB of plain English text) the local Rust engine is used, and it looks through the same words. On the test data Rust was about 12 times faster there. If the Rust engine cannot load, JavaScript does all the work and nothing is lost. Every installer build starts the packaged program and checks that Rust answers a search inside it, on Windows, macOS and Linux. Rust works only on this computer and has no network access.

## Offline acceptance

`tests/offline-acceptance.e2e.test.js` opens the real Workspace three times with the network turned off, using a new, empty profile each time. `tests/offline/network-recorder.js` blocks every connection that the main process or any window tries to make, and records each attempt. Brightdesk Notes, Pages, Sheets, Decks, Database, Forms, Lists, Planner and To Do use the same recorder. The Workspace-specific steps are in `tests/offline/product-steps.js`: opening My workspace from the home view, adding text blocks to its first page, and searching the pages. The test checks that:

- the first-start agreement, opening a page, new blocks and installing a bundled language pack all work without a connection;
- adding blocks still saves while an update check fails, and the check can be tried again without restarting;
- after closing and reopening, all the blocks are still there and page search finds them;
- no request carries the workspace content, and nothing tries to reach anywhere except the official update locations. In the current run, Workspace made no network attempts at all.

The installed-program check (`scripts/verify-offline-work.js`) accepts that the Windows and macOS installers collect the Terms agreement during installation, so the installed program opens straight into the product there. On Linux the check still requires the first-launch Terms window.

It needs a display, so `npm test` skips it. To run it on Windows or macOS, use `BRIGHTDESK_OFFLINE_E2E=1 npm run test:offline`. On Linux, put `xvfb-run -a` in front. To keep the evidence files, set `BRIGHTDESK_OFFLINE_REPORT` to a folder. `.github/workflows/offline-acceptance.yml` runs the test on Windows, macOS and Linux for every change to Workspace, and keeps the evidence for 30 days.

The test runs Workspace from its source code.

### Offline acceptance on the installed program

`scripts/verify-installed-acceptance.js` runs the cases of the Brightdesk offline-first test matrix on the program the installer puts in place. `scripts/verify-installer.js` calls it for every installed form (Windows installer, macOS disk image and package, Linux deb package and AppImage), and the installer workflow keeps a report of every case for 30 days (the `Brightdesk-Workspace-offline-evidence-<platform>` files of each run). The internet is replaced by a stand-in that refuses requests, or later lets a secure connection begin and hangs up, and keeps the first bytes of each request. It checks:

- OF-003: a project page is made from the home view with a note, a checklist whose item is ticked off, and a progress tracker task with a due date and a state; page search finds the page by each of them. A Business workspace is made with a high-priority project (found by project search and the priority filter) and a linked resource found by resource search. The test also links a second file through the Resources page's **Choose file** button and the system's Open window, answered inside the program's main process with a file it chose, and checks that Workspace's resource list on this computer points at it ("OF-003 resource Open window"). That file's **Open file** button then asks the system to open exactly that file with its default program; the check answers this in the main process too, so no other program is started on the test computer, and sees Workspace say the file was opened ("OF-003 opening a linked file");
- dictation: the bundled speech model starts, processes one second of generated sound and stops without any network request. It produces no words from synthetic sound, which is expected; speech recognition itself is not verified, because the test computers have no microphone;
- OF-004: a picture made by the test is added through the real file field, kept on this computer and drawn on the page; a Workspace backup with the picture in it is made and read back by Workspace's own code. Home > Back up saves the backup file through the system's Save window, and Home > Restore a backup on another customer's Workspace opens it through the system's Open window and adds its workspaces, pages, projects and picture beside that customer's own. The check answers those windows with files it chose, inside the program's main process (reached with `--inspect`), because an unattended test cannot click them; nothing in Workspace is changed for it. Workspace has no command that opens an Office file as it is: a Word file comes in through File > New > Import a template, so the check makes a Word file, imports it through the system's Open window, makes a page from it with the template's Create button and checks that the page holds the file's heading and paragraph ("OF-004 Word template import");
- the reopen check: after a sudden stop and a restart, every workspace, page, ticked item, task, project, resource and the picture are still there and search finds them;
- OF-005: a resource list stopped half way through being written (the `.tmp` file its writer leaves before the final rename) is not used, the last complete list is, and it is written again whole. The workspaces themselves live in Chromium's local storage, whose journal cannot be stopped at a chosen byte from outside;
- OF-007 and OF-008: an optional font download and the update check fail cleanly offline while a new block still saves; after reconnecting, nothing is repeated by itself and asking for new fonts works again without a restart. Workspace has no online language-resource download, so that part is not run;
- OF-010: unique marker words in pages, file names and folders appear in no request, and only the update and Brightdesk-Fonts addresses are asked for;
- OF-011: bundled fonts and language packs work offline and a language that is not provided gives only its own message. A wrong word typed in a text box gets a correction from the right-click menu;
- OF-012: a Business workspace in the earlier format, before pages had kinds and before the Resources page, is moved to the current format offline with its project kept. A move stopped half way is not tested: the move happens in memory and is written by the save right after loading.

`tests/installed-acceptance.test.js` proves the stand-in internet catches customer words in an address, a header or the start of a secure connection, and checks the interrupted resource list and the earlier format against Workspace's own code. The update check is not yet configured in these builds, so a real update feed failing has not been tested, and the offline-first status stays **In progress**.

The check ends the program at once, like a power cut, and waits until it has really ended. Windows can report an error when a part of the program has just closed by itself; that alone no longer fails the check. `tests/installed-check-clean-up.test.js` proves this, and that a program still running after 15 seconds does fail it.

## The former Suite

Brightdesk Workspace is a product of its own. The former Suite's welcome page, product list and product centre have been removed. If saved settings cannot be read, Workspace still opens. The hidden screens of the other nine products and the code behind them have been removed too. Work that an earlier version saved for them is kept on the computer as it was.

## While the window opens

Nothing is drawn until the Brightdesk Workspace window has started. Before this, the page the window is built from showed for a moment each time the window opened.

## When the checks run

Every check runs on every change to Brightdesk Workspace, on Windows, on macOS (Apple silicon and an Intel Mac) and on Linux: the tests, and the installers, which are built, installed and used offline, with their voice parts. The same checks also run once a day, early in the morning Sydney time, and in runs started by hand. A release builds and checks its own installers and their voice parts before anything is published. The owner asked for no check to be skipped, so a change can wait longer for GitHub's machines.

### Dependency security note

The build-time `js-yaml` dependency is locked to patched version `4.3.3` to address GHSA-2xrw-5p2q-h55j. Electron Builder remains pinned at `26.18.1`. This is a dependency and lockfile security update only; it does not change the product UI, customer data formats or application workflows.

## Ready to type in straight away

Brightdesk Workspace shows your work before the computer has finished listing its fonts, which can take many seconds. What you type meanwhile stays when the fonts arrive. `tests/slow-start.e2e.test.js` covers it in the real product.

