// The separate Brightdesk Workspace window: command row, workspaces and pages, a drawn cover and the page itself.
(() => {
  'use strict';

  const frame = window.BrightdeskFrame;
  const { bar, make } = frame;
  const $ = id => document.getElementById(id);
  const ui = () => window.BrightdeskWorkspaceUI;
  const pageBlocks = window.BrightdeskPageBlocks;
  const startOf = type => pageBlocks.BLOCKS.find(block => block.type === type).start;
  const links = window.BrightdeskWorkspaceLinks;
  const pictures = window.BrightdeskWorkspacePictures;
  const mentions = window.BrightdeskWorkspaceMentions;
  const comments = window.BrightdeskWorkspaceComments;
  const parts = window.BrightdeskWorkspaceParts;
  const extras = window.BrightdeskWorkspaceExtras;
  const looks = window.BrightdeskWorkspaceLooks;
  const DRAGGED = 'application/x-brightdesk-page';
  let add = null;
  let path = null;
  let around = null;

  const pageOpen = () => !$('workspace-content').hidden;

  // New pictures go under a line, or in the place of the empty line that asked for them.
  async function addPictures(chosen, { afterId, insteadOf } = {}) {
    const page = ui().page();
    const kept = [];
    for (const file of chosen) {
      try {
        kept.push(await pictures.keep(file));
      } catch (error) {
        frame.showMessage(error.message);
      }
    }
    if (!kept.length) return;
    ui().change((api, workspace) => {
      let last = insteadOf || afterId;
      let next = workspace;
      for (const picture of kept) {
        const id = crypto.randomUUID();
        next = api.addBlock(next, page.id, { type: 'picture', picture }, { id, afterId: last });
        last = id;
      }
      return insteadOf ? api.deleteBlock(next, page.id, insteadOf) : next;
    });
  }

  function addBlock(type) {
    if (type === 'picture') return pictures.choose(files => void addPictures(files));
    $('workspace-block-type').value = type;
    $('workspace-block-type').dispatchEvent(new Event('change'));
    $('workspace-block-content').value = startOf(type);
    $('workspace-add-block').requestSubmit();
    const blocks = document.querySelectorAll('#workspace-block-list .workspace-block');
    writeIn(blocks[blocks.length - 1]);
    return undefined;
  }

  // The first words are only a start, so they are chosen and the next letter replaces them.
  function writeIn(card) {
    const field = card?.querySelector('.workspace-check-add input, input[type="text"], textarea');
    field?.focus();
    field?.select();
  }
  const cardOf = id => document.querySelector(`#workspace-block-list [data-block-id="${CSS.escape(id)}"]`);

  // There is nothing to write in these, so a new line follows them.
  const isDrawn = type => ['divider', 'contents'].includes(type);
  function convert(field, id, type) {
    const unused = field.defaultValue === '' || pageBlocks.BLOCKS.some(block => block.start === field.defaultValue);
    field.value = field.defaultValue;
    if (type === 'picture') return pictures.choose(files => void addPictures(files, unused ? { insteadOf: id } : { afterId: id }));
    ui().change((api, workspace, pageId) => {
      const changed = api.convertBlock(workspace, pageId, id, { type, content: startOf(type) });
      return isDrawn(type) ? api.addBlock(changed, pageId, { type: 'paragraph', content: startOf('paragraph') }, { afterId: id }) : changed;
    });
    writeIn(isDrawn(type) ? cardOf(id)?.nextElementSibling : cardOf(id));
    return undefined;
  }

  function arrangeBlock(card) {
    const field = card.querySelector('.workspace-block-content');
    if (!field) return;
    const id = card.dataset.blockId;
    // Switching between Personal and Business can leave the previous page's blocks here until they are drawn
    // again; those are not part of the open page, so they are left alone.
    const block = ui()
      .page()
      ?.blocks.find(item => item.id === id);
    if (!block) return;
    const { type } = block;
    field.title = 'Type / to add something else, or @ to mention a page, a person or a date';
    const workspace = ui().workspace();
    mentions.listen(field, {
      workspace,
      pageId: ui().page().id,
      pick({ content, caret, person }) {
        // The old field speaks up once more when it is drawn anew, and must not bring the half-written name back.
        field.value = field.defaultValue;
        ui().change((api, now, pageId) => api.updateBlock(person ? api.addPerson(now, person) : now, pageId, id, { content }));
        const next = cardOf(id)?.querySelector('.workspace-block-content');
        if (!next) return;
        // What is kept has no space at its end, but the next word needs one.
        next.value = content;
        next.focus();
        next.setSelectionRange(caret, caret);
      }
    });
    mentions.colour(field, { workspace, openPage: ui().openPage });
    field.addEventListener('paste', event => {
      const files = pictures.among(event.clipboardData.files);
      if (!files.length || event.clipboardData.getData('text/plain')) return;
      event.preventDefault();
      void addPictures(files, { afterId: id });
    });
    field.addEventListener('input', () => {
      if (field.value === '/') return pageBlocks.openSlashMenu({ field, drawIcon: frame.icon, pick: picked => convert(field, id, picked) });
      const marked = pageBlocks.markBlock(field.value);
      if (marked) convert(field, id, marked);
    });
    field.addEventListener('keydown', event => {
      if (event.key !== 'Enter' || event.shiftKey || event.isComposing || !field.value.trim()) return;
      event.preventDefault();
      // A list goes on with another line of the same kind.
      const next = ['bullet', 'numbered'].includes(type) ? type : 'paragraph';
      const content = field.value;
      ui().change((api, workspace, pageId) =>
        api.addBlock(api.updateBlock(workspace, pageId, id, { content }), pageId, { type: next, content: startOf(next) }, { afterId: id })
      );
      writeIn(cardOf(id)?.nextElementSibling);
    });
  }

  const movePage = (id, holder) => ui().change((api, workspace) => api.movePage(workspace, id, holder));
  function takePages(place, holder) {
    place.addEventListener('dragover', event => {
      if (!event.dataTransfer.types.includes(DRAGGED)) return;
      event.preventDefault();
      event.stopPropagation();
      place.classList.add('is-over');
    });
    place.addEventListener('dragleave', () => place.classList.remove('is-over'));
    place.addEventListener('drop', event => {
      const id = event.dataTransfer.getData(DRAGGED);
      place.classList.remove('is-over');
      if (!id) return;
      event.preventDefault();
      event.stopPropagation();
      if (id !== holder) movePage(id, holder);
    });
  }

  // The right-click menu of a page at the side. Rename and Delete open the page first, as their buttons work on the open page.
  function openPageMenu(event, pageId) {
    event.preventDefault();
    const { pages } = ui().workspace();
    const page = pages.find(item => item.id === pageId);
    if (!page) return null;
    const point = { getBoundingClientRect: () => ({ left: event.clientX, bottom: event.clientY }) };
    const places = [
      ...(page.parentId ? [{ caption: 'No other page', pick: () => movePage(pageId, '') }] : []),
      ...links
        .pageTree(pages)
        .filter(row => row.page.id !== pageId && row.page.id !== page.parentId && !links.isInside(pages, row.page.id, pageId))
        .map(row => ({ caption: '\u2003'.repeat(row.depth) + row.page.title, own: true, pick: () => movePage(pageId, row.page.id) }))
    ];
    const thenOpen = button => () => {
      ui().openPage(pageId);
      $(button).click();
    };
    return frame.menu(point, page.title, [
      { caption: 'Open', pick: () => ui().openPage(pageId) },
      { caption: 'New page inside', pick: () => ui().newPage(pageId) },
      { caption: 'Rename this page…', pick: thenOpen('workspace-rename-page') },
      ...(places.length ? [{ caption: 'Move this page into', pick: () => frame.menu(point, 'Move this page into', places) }] : []),
      { caption: 'Delete this page', pick: thenOpen('workspace-delete-page') }
    ], 'workspace-page-menu');
  }

  // Each page at the side can open, take a page inside it, and be dragged into another page.
  function arrangePages() {
    const closed = new Set();
    const shown = new Set([...document.querySelectorAll('#workspace-page-list .workspace-page-item')].map(item => item.dataset.pageId));
    ui()
      .workspace()
      ?.pages.forEach(page => page.parentId && !shown.has(page.id) && closed.add(page.parentId));
    document.querySelectorAll('#workspace-page-list .workspace-page-item').forEach(item => {
      const { pageId, kids } = item.dataset;
      const title = item.textContent;
      const row = make('div', { className: 'workspace-page-row' });
      row.style.setProperty('--depth', item.style.getPropertyValue('--depth'));
      item.replaceWith(row);
      const small = (caption, drawing, className, action) => {
        const button = make('button', { type: 'button', className, title: caption }, [frame.icon(drawing, 13)]);
        button.setAttribute('aria-label', caption);
        button.addEventListener('click', action);
        return button;
      };
      const open = !closed.has(pageId);
      const toggle = Number(kids)
        ? small(`${open ? 'Close' : 'Open'} ${title}`, open ? 'down' : 'forward', 'workspace-page-toggle', () => ui().togglePage(pageId))
        : make('i');
      if (Number(kids)) toggle.setAttribute('aria-expanded', String(open));
      row.append(
        toggle,
        item,
        small(`New page inside ${title}`, 'plus', 'workspace-page-more', () => ui().newPage(pageId))
      );
      item.title = title;
      item.draggable = true;
      item.addEventListener('dragstart', event => event.dataTransfer.setData(DRAGGED, pageId));
      row.addEventListener('contextmenu', event => openPageMenu(event, pageId));
      takePages(row, pageId);
    });
  }

  function arrangeAround() {
    const page = pageOpen() && ui().page();
    const workspace = ui().workspace();
    const toPage = item => {
      const button = make('button', { type: 'button', text: item.title });
      button.addEventListener('click', () => ui().openPage(item.id));
      return button;
    };
    const holders = page ? links.pathTo(workspace.pages, page.id) : [];
    path.hidden = !holders.length;
    path.replaceChildren(...holders.flatMap(item => [toPage(item), make('span', { text: '/' })]));
    const group = (caption, pages) => (pages.length ? [make('div', {}, [make('b', { text: caption }), ...pages.map(toPage)])] : []);
    const linkedFrom = found => {
      if (!found.length) return [];
      const rows = found.map(({ page: from, lines }) => {
        const line = make('button', { type: 'button', className: 'workspace-link-line', text: lines[0].text, title: 'Open the page at this line' });
        line.addEventListener('click', () => {
          ui().openPage(from.id);
          comments.goTo(lines[0].blockId);
        });
        return make('p', {}, [toPage(from), line, ...(lines.length > 1 ? [make('small', { text: `and ${lines.length - 1} more` })] : [])]);
      });
      return [make('div', { className: 'workspace-linked' }, [make('b', { text: `Pages that link here (${found.length})` }), ...rows])];
    };
    around.replaceChildren(
      ...(page
        ? [
            ...group(
              'Pages inside',
              workspace.pages.filter(item => item.parentId === page.id)
            ),
            ...linkedFrom(links.linksTo(workspace, page.id))
          ]
        : [])
    );
    around.hidden = !around.childElementCount;
  }

  function arrange() {
    document.querySelectorAll('#workspace-app-wrap :is(.workspace-list-item, .workspace-page-item)').forEach(item => item.classList.add('bd-side-item'));
    arrangePages();
    document.querySelectorAll('#workspace-block-list .workspace-block').forEach(arrangeBlock);
    comments.arrange(pageOpen() && !$('workspace-add-block').hidden ? ui().page() : null);
    arrangeAround();
    looks.arrange();
    add.hidden = !pageOpen() || $('workspace-add-block').hidden;
    renderToolbar();
  }

  function lineNumber(blocks, block) {
    const at = blocks.indexOf(block);
    let first = at;
    while (blocks[first - 1]?.type === 'numbered') first -= 1;
    return at - first + 1;
  }

  function pageText() {
    const page = ui().page();
    if (!pageOpen() || !page) return '';
    return page.blocks
      .map(block => {
        if (block.type === 'divider') return '----------';
        if (block.type === 'picture') return `[Picture: ${block.content || block.picture.name}]`;
        if (block.type === 'table')
          return extras
            .asRows(block)
            .map(row => row.join('\t'))
            .join('\n');
        if (block.type === 'contents')
          return extras
            .contentsOf(page.blocks)
            .map(line => `- ${line.text}`)
            .join('\n');
        if (parts.isTable(block.type))
          return parts
            .table(block)
            .map(row => row.join('\t'))
            .join('\n');
        if (block.type === 'numbered') return `${lineNumber(page.blocks, block)}. ${block.content}`;
        if (block.type === 'quote') return `"${block.content}"`;
        if (block.type === 'checklist') return block.items.map(item => `${item.checked ? '[x]' : '[ ]'} ${item.text}`).join('\n');
        return block.type === 'bullet' ? `- ${block.content}` : block.content;
      })
      .join('\n\n');
  }

  function drawPage() {
    const page = ui().page();
    const title = $('workspace-page-title').textContent;
    const shown = document.querySelector('#workspace-content > section:not([hidden])');
    if (!pageOpen()) return [make('h1', { text: $('workspace-home-title').textContent }), make('p', { text: $('workspace-home-panel').innerText })];
    if (shown)
      return [make('h1', { text: title }), ...[...shown.querySelectorAll('[role="listitem"], article')].map(item => make('p', { text: item.innerText }))];
    return [
      make('h1', { text: page.icon ? `${page.icon} ${title}` : title }),
      ...page.blocks.map(block => {
        if (block.type === 'heading') return make('h2', { text: block.content });
        if (block.type === 'divider') return make('hr');
        if (block.type === 'picture') {
          const image = make('img', { src: pictures.shown(block.picture.id), alt: block.content || block.picture.name });
          image.style.width = `${block.picture.width}%`;
          return make('figure', {}, [image, make('figcaption', { text: block.content })]);
        }
        if (block.type === 'table') {
          const [names, ...rows] = extras.asRows(block);
          return frame.printTable(names, rows);
        }
        if (block.type === 'contents')
          return make(
            'ul',
            {},
            extras.contentsOf(page.blocks).map(line => make('li', { text: line.text }))
          );
        if (parts.isTable(block.type)) {
          const [names, ...rows] = parts.table(block);
          return frame.printTable(names, rows);
        }
        if (block.type === 'code') return make('pre', { text: block.content });
        if (block.type === 'numbered') return make('p', { text: `${lineNumber(page.blocks, block)}.  ${block.content}` });
        if (block.type === 'quote') return make('blockquote', { text: block.content });
        if (block.type === 'checklist')
          return make('p', {
            text: block.items.map(item => `${item.checked ? '☑' : '☐'} ${item.text}`).join('\n')
          });
        return make('p', {
          text: block.type === 'bullet' ? `•  ${block.content}` : block.content
        });
      })
    ];
  }

  function start() {
    pageBlocks.addStyles();
    const panel = $('workspace-app-wrap');
    panel.classList.add('bd-panel');
    comments.setUp(panel, ui);
    // Closing the pane also lets go of its button.
    new MutationObserver(() => renderToolbar()).observe(panel, { attributes: true, attributeFilter: ['class'] });
    panel.querySelector('.workspace-sidebar').classList.add('bd-side');
    $('workspace-home-button').classList.add('bd-side-item');
    $('workspace-home-button').replaceChildren(frame.icon('home', 17), 'Home');
    add = make('div', { className: 'workspace-add' }, [make('span', { text: 'Add' })]);
    pageBlocks.BLOCKS.forEach(({ type, icon, caption }) => {
      const button = make('button', { type: 'button' }, [frame.icon(icon, 16), caption]);
      button.setAttribute('aria-label', `Add ${caption.toLowerCase()}`);
      button.addEventListener('click', () => addBlock(type));
      add.append(button);
    });
    const list = $('workspace-block-list');
    around = make('div', { className: 'workspace-around', hidden: true });
    path = make('nav', { className: 'workspace-path', hidden: true });
    path.setAttribute('aria-label', 'Pages that hold this page');
    list.after(add, around);
    $('workspace-page-title').before(path);
    looks.setUp(panel, ui);
    takePages($('workspace-pages-section').querySelector('.workspace-pages-heading'), '');
    list.addEventListener('dragover', event => event.dataTransfer.types.includes('Files') && event.preventDefault());
    list.addEventListener('drop', event => {
      const files = pictures.among(event.dataTransfer.files);
      if (!files.length) return;
      event.preventDefault();
      void addPictures(files, { afterId: event.target.closest('[data-block-id]')?.dataset.blockId });
    });
    const printing = window.BrightdeskWorkspacePrint.create({
      isOpen: pageOpen,
      page: () => ui().page(),
      workspace: () => ui().workspace(),
      openPage: id => ui().openPage(id),
      draw: drawPage,
      loadPictures: pictures.load
    });
    frame.start({
      id: 'loop',
      layout: 'bar',
      productName: 'Brightdesk Workspace',
      files: false,
      searchBox: 'workspace-page-search',
      statusFrom: 'workspace-status',
      create: [
        { caption: 'New page', pick: () => $('workspace-add-page').click() },
        { caption: 'New workspace', about: 'With its own pages', picture: 'new-workspace', pick: () => $('workspace-add').click() }
      ],
      templates: {
        items: window.BrightdeskWorkspaceTemplates.items,
        first: 4,
        open: id => {
          let made;
          const isAdded = ui().change((service, workspace) => {
            made = window.BrightdeskWorkspaceTemplates.addTo(service, workspace, id);
            return made.workspace;
          });
          if (isAdded) ui().openPage(made.pageId);
        },
        own: window.brightdesk.templates && {
          list: () => window.brightdesk.templates.list(),
          import: () => window.brightdesk.templates.import(),
          open: async id => {
            const made = await window.brightdesk.templates.open(id);
            let pageId;
            const isAdded = ui().change((service, workspace) => {
              const added = window.BrightdeskWorkspaceTemplates.addImported(service, workspace, made);
              pageId = added.pageId;
              return added.workspace;
            });
            if (isAdded) ui().openPage(pageId);
          },
          preview: id => window.brightdesk.templates.preview(id),
          remove: id => window.brightdesk.templates.remove(id),
          findOnline: () => window.brightdesk.templates.findOnline()
        },
        note: 'The picture shows what opens. Dates are counted from today, and you can change everything.',
        shape: '4 / 3',
        width: 230
      },
      exportCaption: 'Back up all workspaces…',
      exportFile: () => $('workspace-home-backup-button').click(),
      read: () => ui().read(),
      write: () => ui().write(),
      restore: text => ui().restore(text),
      subject: () => (pageOpen() ? $('workspace-page-title').textContent : 'Workspace'),
      emailText: pageText,
      scopes: printing.scopes,
      chooseScope: printing.choose,
      printed: printing.printed,
      tabs: () => window.BrightdeskProductWindow.tabs,
      currentTab: () => 'home',
      openTab: () => {},
      renderRibbon: () => renderToolbar()
    });
  }

  window.BrightdeskProductWindow = Object.freeze({
    start,
    arrange,
    tabs: [['home', 'Home']],
    renderRibbon(toolbar) {
      const page = pageOpen();
      bar(toolbar, 'plus', 'New page', () => $('workspace-add-page').click()).classList.add('is-main');
      bar(toolbar, 'board', 'New workspace', () => $('workspace-add').click());
      bar(
        toolbar,
        'rename',
        'Rename',
        button =>
          frame.menu(button, 'Rename', [
            ...(page
              ? [
                  {
                    caption: 'Rename this page…',
                    pick: () => $('workspace-rename-page').click()
                  }
                ]
              : []),
            {
              caption: 'Rename this workspace…',
              pick: () => $('workspace-rename').click()
            }
          ]),
        { menu: true }
      );
      if (page)
        bar(
          toolbar,
          'contents',
          'Move',
          button => {
            const { pages } = ui().workspace();
            const { id, parentId } = ui().page();
            frame.menu(button, 'Move this page into', [
              ...(parentId ? [{ caption: 'No other page', pick: () => movePage(id, '') }] : []),
              ...links
                .pageTree(pages)
                .filter(row => row.page.id !== id && row.page.id !== parentId && !links.isInside(pages, row.page.id, id))
                .map(row => ({ caption: '\u2003'.repeat(row.depth) + row.page.title, pick: () => movePage(id, row.page.id) }))
            ]);
          },
          { menu: true, hint: 'Put this page inside another page' }
        );
      bar(
        toolbar,
        'trash',
        'Delete',
        button =>
          frame.menu(button, 'Delete', [
            ...(page
              ? [
                  {
                    caption: 'Delete this page',
                    pick: () => $('workspace-delete-page').click()
                  }
                ]
              : []),
            {
              caption: 'Delete this workspace',
              pick: () => $('workspace-delete').click()
            }
          ]),
        { menu: true }
      );
      const open = page && !$('workspace-add-block').hidden ? ui().page() : null;
      if (open) {
        bar(toolbar, 'smile', 'Emoji', () => looks.openEmojis(), { hint: 'Emoji: add one where the cursor was' }).classList.add('is-only-icon');
        bar(toolbar, 'find', 'Find', () => looks.openFind(), { hint: 'Find words in this page' }).classList.add('is-only-icon');
        const count = comments.count(open);
        bar(
          toolbar,
          'comment',
          count ? `Comments ${count}` : 'Comments',
          () => {
            comments.toggle();
            renderToolbar();
          },
          { pressed: comments.isOpen() }
        );
        if (open.blocks.some(block => block.type === 'heading'))
          bar(
            toolbar,
            'fold',
            'Sections',
            button =>
              frame.menu(button, 'Sections', [
                { caption: 'Fold every section', pick: () => ui().change((api, workspace, pageId) => api.foldSections(workspace, pageId, true)) },
                { caption: 'Open every section', pick: () => ui().change((api, workspace, pageId) => api.foldSections(workspace, pageId, false)) }
              ]),
            { menu: true, hint: 'Sections: fold or open the lines under the headings' }
          ).classList.add('is-only-icon');
      }
      const font = $('workspace-page-font');
      if (page) {
        // The shared font list finds these two by this name, because their labels change with the language.
        frame.choice(toolbar, {
          caption: 'Page font',
          width: 150,
          value: font.value,
          choices: [...font.options].map(option => [option.value, option.text]),
          pick: value => {
            window.BrightdeskWorkspaceTypography.showFont(font, value);
            font.dispatchEvent(new Event('change'));
          }
        }).dataset.fontMenu = 'font';
      }
      const size = $('workspace-page-size');
      if (size && page)
        frame.choice(toolbar, {
          caption: 'Font size',
          width: 62,
          value: size.value,
          choices: [...size.options].map(option => [option.value, option.text]),
          pick: value => {
            window.BrightdeskDocumentText.showChoice(size, value);
            size.dispatchEvent(new Event('change'));
          }
        }).dataset.fontMenu = 'size';
      window.BrightdeskDictation.addTool(toolbar, undefined, 'small');
      frame.addAppearanceMenu(toolbar);
    }
  });
})();
