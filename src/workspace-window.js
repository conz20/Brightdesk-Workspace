// The separate Brightdesk Workspace window: command row, workspaces and pages, a drawn cover and the page itself.
(() => {
  'use strict';

  const frame = window.BrightdeskFrame;
  const { bar, make } = frame;
  const $ = id => document.getElementById(id);
  const ui = () => window.BrightdeskWorkspaceUI;
  const pageBlocks = window.BrightdeskPageBlocks;
  const startOf = type => pageBlocks.BLOCKS.find(block => block.type === type).start;
  let add = null;

  const pageOpen = () => !$('workspace-content').hidden;

  function addBlock(type) {
    $('workspace-block-type').value = type;
    $('workspace-block-type').dispatchEvent(new Event('change'));
    $('workspace-block-content').value = startOf(type);
    $('workspace-add-block').requestSubmit();
    const blocks = document.querySelectorAll('#workspace-block-list .workspace-block');
    writeIn(blocks[blocks.length - 1]);
  }

  // The first words are only a start, so they are chosen and the next letter replaces them.
  function writeIn(card) {
    const field = card?.querySelector('.workspace-check-add input, input[type="text"], textarea');
    field?.focus();
    field?.select();
  }
  const cardOf = id => document.querySelector(`#workspace-block-list [data-block-id="${CSS.escape(id)}"]`);

  function convert(field, id, type) {
    field.value = field.defaultValue;
    ui().change((api, workspace, pageId) => {
      const changed = api.convertBlock(workspace, pageId, id, { type, content: startOf(type) });
      return type === 'divider' ? api.addBlock(changed, pageId, { type: 'paragraph', content: startOf('paragraph') }, { afterId: id }) : changed;
    });
    writeIn(type === 'divider' ? cardOf(id)?.nextElementSibling : cardOf(id));
  }

  function arrangeBlock(card) {
    const field = card.querySelector('.workspace-block-content');
    if (!field) return;
    const id = card.dataset.blockId;
    const { type } = ui()
      .page()
      .blocks.find(block => block.id === id);
    field.title = 'Type / to add something else';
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

  function arrange() {
    document.querySelectorAll('#workspace-app-wrap :is(.workspace-list-item, .workspace-page-item)').forEach(item => item.classList.add('bd-side-item'));
    document.querySelectorAll('#workspace-block-list .workspace-block').forEach(arrangeBlock);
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
        if (block.type === 'table') return block.rows.map(row => row.join('\t')).join('\n');
        if (block.type === 'numbered') return `${lineNumber(page.blocks, block)}. ${block.content}`;
        if (block.type === 'quote') return `"${block.content}"`;
        if (block.type === 'checklist') return block.items.map(item => `${item.checked ? '[x]' : '[ ]'} ${item.text}`).join('\n');
        return block.type === 'bullet' ? `- ${block.content}` : block.content;
      })
      .join('\n\n');
  }

  function printed() {
    const page = ui().page();
    const title = $('workspace-page-title').textContent;
    const shown = document.querySelector('#workspace-content > section:not([hidden])');
    if (!pageOpen()) return [make('h1', { text: $('workspace-home-title').textContent }), make('p', { text: $('workspace-home-panel').innerText })];
    if (shown)
      return [make('h1', { text: title }), ...[...shown.querySelectorAll('[role="listitem"], article')].map(item => make('p', { text: item.innerText }))];
    return [
      make('h1', { text: title }),
      ...page.blocks.map(block => {
        if (block.type === 'heading') return make('h2', { text: block.content });
        if (block.type === 'divider') return make('hr');
        if (block.type === 'table') return frame.printTable(block.rows[0], block.rows.slice(1));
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
    $('workspace-block-list').after(add);
    frame.start({
      id: 'loop',
      layout: 'bar',
      productName: 'Brightdesk Workspace',
      files: false,
      searchBox: 'workspace-page-search',
      statusFrom: 'workspace-status',
      create: [
        { caption: 'New page', pick: () => $('workspace-add-page').click() },
        { caption: 'New workspace', drawing: 'pages', pick: () => $('workspace-add').click() }
      ],
      exportCaption: 'Back up all workspaces…',
      exportFile: () => $('workspace-home-backup-button').click(),
      read: () => ui().read(),
      write: () => ui().write(),
      restore: text => ui().restore(text),
      subject: () => (pageOpen() ? $('workspace-page-title').textContent : 'Workspace'),
      emailText: pageText,
      printed,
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
      const font = $('workspace-page-font');
      if (page) {
        frame.choice(toolbar, {
          caption: 'Page font',
          width: 150,
          value: font.value,
          choices: [...font.options].map(option => [option.value, option.text]),
          pick: value => {
            window.BrightdeskWorkspaceTypography.showFont(font, value);
            font.dispatchEvent(new Event('change'));
          }
        });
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
        });
      window.BrightdeskDictation.addTool(toolbar, undefined, 'small');
      frame.addAppearanceMenu(toolbar);
    }
  });
})();
