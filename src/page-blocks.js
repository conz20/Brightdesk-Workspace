// The kinds of content a page can hold, the menu that opens with "/", short marks such as "# ", and tables.
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BrightdeskPageBlocks = api;
})(typeof window === 'undefined' ? globalThis : window, () => {
  'use strict';

  const BLOCKS = [
    {
      type: 'paragraph',
      icon: 'textBox',
      caption: 'Text',
      words: 'text paragraph',
      start: 'New text'
    },
    {
      type: 'heading',
      icon: 'contents',
      caption: 'Heading',
      words: 'heading title',
      start: 'New heading'
    },
    {
      type: 'bullet',
      icon: 'bullets',
      caption: 'Bulleted list',
      words: 'bullet bulleted list',
      start: 'New point'
    },
    {
      type: 'numbered',
      icon: 'numbering',
      caption: 'Numbered list',
      words: 'numbered number list',
      start: 'New point'
    },
    {
      type: 'checklist',
      icon: 'check',
      caption: 'Checklist',
      words: 'checklist list tasks todo',
      start: ''
    },
    {
      type: 'table',
      icon: 'table',
      caption: 'Table',
      words: 'table grid',
      start: ''
    },
    {
      type: 'voting',
      icon: 'vote',
      caption: 'Voting table',
      words: 'voting vote ideas poll',
      start: ''
    },
    {
      type: 'tracker',
      icon: 'tracker',
      caption: 'Progress tracker',
      words: 'progress tracker status',
      start: ''
    },
    {
      type: 'board',
      icon: 'board',
      caption: 'Board',
      words: 'board kanban cards columns',
      start: ''
    },
    {
      type: 'code',
      icon: 'code',
      caption: 'Code',
      words: 'code program',
      start: ''
    },
    {
      type: 'picture',
      icon: 'picture',
      caption: 'Picture',
      words: 'picture image photo',
      start: ''
    },
    {
      type: 'callout',
      icon: 'caption',
      caption: 'Callout',
      words: 'callout note',
      start: 'Something to remember'
    },
    {
      type: 'quote',
      icon: 'quote',
      caption: 'Quote',
      words: 'quote',
      start: 'New quote'
    },
    {
      type: 'divider',
      icon: 'line',
      caption: 'Divider',
      words: 'divider line',
      start: ''
    }
  ];
  const MARKS = new Map([
    ['# ', 'heading'],
    ['- ', 'bullet'],
    ['* ', 'bullet'],
    ['1. ', 'numbered'],
    ['> ', 'quote'],
    ['[] ', 'checklist'],
    ['[ ] ', 'checklist'],
    ['--- ', 'divider'],
    ['``` ', 'code']
  ]);
  const STYLES = `
@media screen {
html.bd-loop .workspace-block:not(.workspace-block-numbered) { counter-reset: workspace-line; }
html.bd-loop .workspace-block-numbered { padding-left: 26px; counter-increment: workspace-line; }
html.bd-loop .workspace-block-numbered::before { content: counter(workspace-line) "."; position: absolute; top: 8px; left: 2px; width: 20px; font-size: 14.5px; text-align: right; }
html.bd-loop .workspace-block-quote { margin: 8px 0; padding: 2px 0 2px 12px; border-left: 3px solid var(--bd-track); border-radius: 0; }
html.bd-loop .bd-panel .workspace-block-quote .workspace-block-content.workspace-block-content { color: var(--bd-quiet); font-style: italic; }
html.bd-loop .workspace-table { display: grid; grid-template-columns: minmax(0, 1fr) 24px; gap: 4px; margin: 10px 0; padding-top: 24px; }
html.bd-loop .workspace-table table { width: 100%; border-collapse: collapse; table-layout: fixed; }
html.bd-loop .workspace-table :is(td, th) { padding: 0; border: 1px solid var(--bd-rule); }
html.bd-loop .workspace-table th { background: var(--bd-bar); }
html.bd-loop .bd-panel .workspace-table :is(td, th) input { box-sizing: border-box; width: 100%; height: 34px; margin: 0; padding: 0 9px; color: var(--bd-ink2); background: none; border: 0; border-radius: 0; box-shadow: none; font: inherit; font-size: 13.5px; }
html.bd-loop .bd-panel .workspace-table th input { font-weight: 600; }
html.bd-loop .workspace-table input:focus { outline: 2px solid var(--bd-accent2); outline-offset: -2px; }
html.bd-loop .workspace-table > button { min-height: 22px; padding: 0; color: var(--bd-quiet); background: var(--bd-bar); border: 0; border-radius: 4px; font: inherit; font-size: 15px; cursor: pointer; opacity: 0; }
html.bd-loop .workspace-block:is(:hover, :focus-within) .workspace-table > button { opacity: 1; }
html.bd-loop .workspace-table > button:hover { color: var(--bd-accent2); background: var(--bd-tint); }
html.bd-loop .workspace-slash { position: fixed; inset: auto; box-sizing: border-box; width: 236px; max-height: 340px; margin: 0; padding: 6px; overflow-y: auto; color: var(--bd-ink2); background: var(--bd-field); border: 1px solid var(--bd-rule); border-radius: 8px; box-shadow: 0 8px 26px rgba(0, 0, 0, .24); font-size: 13.5px; }
html.bd-loop .workspace-slash b { display: block; padding: 5px 9px; color: var(--bd-quiet); font-size: 12px; font-weight: 600; }
html.bd-loop .workspace-slash div { display: flex; align-items: center; gap: 11px; height: 34px; padding: 0 9px; border-radius: 5px; cursor: pointer; }
html.bd-loop .workspace-slash div[aria-selected="true"] { background: var(--bd-tint); }
}`;

  const matchBlocks = words => {
    const start = words.trim().toLowerCase();
    return BLOCKS.filter(block => block.words.split(' ').some(word => word.startsWith(start)));
  };
  const markBlock = text => MARKS.get(text) || null;

  /* ---------- drawing ---------- */
  function addStyles() {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(STYLES);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  }

  function make(tag, properties = {}, children = []) {
    const element = Object.assign(document.createElement(tag), properties);
    element.append(...children);
    return element;
  }

  function drawTable(block, keep) {
    const rows = block.rows.map(row => [...row]);
    const table = make('table');
    rows.forEach((row, at) => {
      const line = table.insertRow();
      row.forEach((value, column) => {
        const cell = make(at ? 'td' : 'th');
        const field = make('input', { type: 'text', value, maxLength: 1000 });
        field.setAttribute('aria-label', at ? `${rows[0][column] || `Column ${column + 1}`}, row ${at}` : `Heading ${column + 1}`);
        field.addEventListener('change', () => {
          rows[at][column] = field.value;
          keep(rows);
        });
        field.addEventListener('keydown', event => {
          // Tab in the last cell adds a row, as it does in other tables.
          if (event.key !== 'Tab' || event.shiftKey || at !== rows.length - 1 || column !== row.length - 1) return;
          event.preventDefault();
          rows[at][column] = field.value;
          keep([...rows, row.map(() => '')], [rows.length, 0]);
        });
        cell.append(field);
        line.append(cell);
      });
    });
    const button = (caption, action) => {
      const part = make('button', {
        type: 'button',
        title: caption,
        textContent: '+'
      });
      part.setAttribute('aria-label', caption);
      part.addEventListener('click', action);
      return part;
    };
    return make('div', { className: 'workspace-table' }, [
      table,
      button('Add a column', () =>
        keep(
          rows.map(row => [...row, '']),
          [0, rows[0].length]
        )
      ),
      button('Add a row', () => keep([...rows, rows[0].map(() => '')], [rows.length, 0]))
    ]);
  }

  // A small list under the line being written. The words after "/" narrow it down.
  function openSlashMenu({ field, drawIcon, pick }) {
    const list = make('div', {
      className: 'workspace-slash',
      popover: 'manual',
      id: 'workspace-slash'
    });
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', 'Add to the page');
    document.body.append(list);
    list.showPopover();
    let found = [];
    let chosen = 0;
    const close = () => {
      list.remove();
      field.removeEventListener('keydown', useKey, true);
      field.removeEventListener('input', show);
      field.removeEventListener('blur', close);
      field.removeAttribute('aria-activedescendant');
    };
    const choose = type => {
      close();
      pick(type);
    };
    function draw() {
      list.replaceChildren(
        make('b', {
          textContent: found.length ? 'Add to the page' : 'Nothing by that name'
        }),
        ...found.map((block, index) => {
          const item = make('div', { id: `workspace-slash-${block.type}` }, [drawIcon(block.icon, 17), block.caption]);
          item.setAttribute('role', 'option');
          item.setAttribute('aria-selected', String(index === chosen));
          item.addEventListener('mousedown', event => {
            event.preventDefault();
            choose(block.type);
          });
          return item;
        })
      );
      if (found[chosen]) field.setAttribute('aria-activedescendant', `workspace-slash-${found[chosen].type}`);
      const place = field.getBoundingClientRect();
      list.style.left = `${Math.min(place.left, window.innerWidth - list.offsetWidth - 8)}px`;
      list.style.top = `${place.bottom + 4 + list.offsetHeight > window.innerHeight ? Math.max(6, place.top - list.offsetHeight - 4) : place.bottom + 4}px`;
      list.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
    }
    function show() {
      if (!field.value.startsWith('/')) return close();
      found = matchBlocks(field.value.slice(1));
      chosen = 0;
      draw();
    }
    function useKey(event) {
      if (!['ArrowDown', 'ArrowUp', 'Enter', 'Tab', 'Escape'].includes(event.key)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.key === 'Escape') return close();
      if (event.key === 'Enter' || event.key === 'Tab') return found[chosen] && choose(found[chosen].type);
      if (!found.length) return;
      chosen = (chosen + (event.key === 'ArrowDown' ? 1 : found.length - 1)) % found.length;
      draw();
    }
    field.addEventListener('keydown', useKey, true);
    field.addEventListener('input', show);
    field.addEventListener('blur', close);
    show();
  }

  return {
    BLOCKS,
    matchBlocks,
    markBlock,
    addStyles,
    drawTable,
    openSlashMenu
  };
});
