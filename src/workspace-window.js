// The separate Brightdesk Workspace window: command row, workspaces and pages, a drawn cover and the page itself.
(() => {
  'use strict';

  const frame = window.BrightdeskFrame;
  const { bar, make } = frame;
  const $ = id => document.getElementById(id);
  const ui = () => window.BrightdeskWorkspaceUI;
  const BLOCKS = [
    ['paragraph', 'textBox', 'Text'],
    ['heading', 'contents', 'Heading'],
    ['bullet', 'bullets', 'Bullet'],
    ['checklist', 'check', 'Checklist'],
    ['callout', 'quote', 'Callout'],
    ['divider', 'line', 'Divider']
  ];
  let add = null;

  const pageOpen = () => !$('workspace-content').hidden;

  function addBlock(type) {
    $('workspace-block-type').value = type;
    $('workspace-block-type').dispatchEvent(new Event('change'));
    $('workspace-block-content').value = ['checklist', 'divider'].includes(type)
      ? ''
      : { heading: 'New heading', callout: 'Something to remember' }[type] || 'New text';
    $('workspace-add-block').requestSubmit();
    const blocks = document.querySelectorAll('#workspace-block-list .workspace-block');
    const field = blocks[blocks.length - 1]?.querySelector('input[type="text"], textarea, .workspace-check-add input');
    field?.focus();
    field?.select();
  }

  function arrange() {
    document.querySelectorAll('#workspace-app-wrap :is(.workspace-list-item, .workspace-page-item)').forEach(item => item.classList.add('bd-side-item'));
    add.hidden = !pageOpen() || $('workspace-add-block').hidden;
    renderToolbar();
  }

  function pageText() {
    const page = ui().page();
    if (!pageOpen() || !page) return '';
    return page.blocks
      .map(block => {
        if (block.type === 'divider') return '----------';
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
    const panel = $('workspace-app-wrap');
    panel.classList.add('bd-panel');
    panel.querySelector('.workspace-sidebar').classList.add('bd-side');
    $('workspace-home-button').classList.add('bd-side-item');
    $('workspace-home-button').replaceChildren(frame.icon('home', 17), 'Home');
    add = make('div', { className: 'workspace-add' }, [make('span', { text: 'Add' })]);
    BLOCKS.forEach(([type, icon, caption]) => {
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
            font.value = value;
            font.dispatchEvent(new Event('change'));
          }
        });
      }
      window.BrightdeskDictation.addTool(toolbar, undefined, 'small');
      frame.addAppearanceMenu(toolbar);
    }
  });
})();
