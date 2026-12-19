// Mentions in a line: the list that opens with "@", and the coloured names that open a page when clicked.
window.BrightdeskWorkspaceMentions = (() => {
  'use strict';

  const links = window.BrightdeskWorkspaceLinks;
  const { make, icon } = window.BrightdeskFrame;

  let open = null;

  function choices(words, workspace, pageId) {
    const asked = words.trim().toLowerCase();
    const has = name => name.toLowerCase().includes(asked);
    const day = by => {
      const date = new Date();
      date.setDate(date.getDate() + by);
      return links.dateWords(date);
    };
    const found = [
      ...workspace.pages
        .filter(page => page.id !== pageId && has(page.title))
        .slice(0, 6)
        .map(page => ({ drawing: 'page', name: page.title })),
      ...(workspace.people || [])
        .filter(has)
        .slice(0, 5)
        .map(name => ({ drawing: 'person', name })),
      ...[
        ['Today', 0],
        ['Tomorrow', 1],
        ['Next week', 7]
      ]
        .filter(([caption]) => has(caption))
        .map(([caption, by]) => ({
          drawing: 'calendar',
          caption,
          name: day(by)
        }))
    ];
    const known = [...workspace.pages.map(page => page.title), ...(workspace.people || [])].some(name => name.toLowerCase() === asked);
    if (asked && !known && !/\s$/.test(words) && asked.split(/\s+/).length <= 4)
      found.push({
        drawing: 'plus',
        caption: `Add ${words.trim()} as a person`,
        name: words.trim(),
        isNew: true
      });
    return found;
  }

  function listen(field, { workspace, pageId, pick }) {
    const asked = () => (field.selectionStart === field.selectionEnd ? links.askedFor(field.value.slice(0, field.selectionStart), workspace) : null);
    field.addEventListener('input', () => {
      if (!open && asked() !== null && !field.value.startsWith('/')) show();
    });

    function show() {
      const list = make('div', {
        className: 'workspace-slash',
        popover: 'manual',
        id: 'workspace-mention'
      });
      list.setAttribute('role', 'listbox');
      list.setAttribute('aria-label', 'Mention');
      document.body.append(list);
      list.showPopover();
      open = list;
      let found = [];
      let chosen = 0;
      const close = () => {
        list.remove();
        open = null;
        field.removeEventListener('keydown', useKey, true);
        field.removeEventListener('input', search);
        field.removeEventListener('blur', close);
        field.removeAttribute('aria-activedescendant');
      };
      const choose = choice => {
        const end = field.selectionStart;
        const start = end - asked().length - 1;
        const words = `@${choice.name} `;
        const after = field.value.slice(end);
        close();
        pick({
          content: field.value.slice(0, start) + words + after.replace(/^ /, ''),
          caret: start + words.length,
          person: choice.isNew ? choice.name : ''
        });
      };
      function draw() {
        list.replaceChildren(
          make('b', { text: 'Mention' }),
          ...found.map((choice, index) => {
            const item = make('div', { id: `workspace-mention-${index}` }, [icon(choice.drawing, 17), choice.caption || choice.name]);
            item.setAttribute('role', 'option');
            item.setAttribute('aria-selected', String(index === chosen));
            item.addEventListener('mousedown', event => {
              event.preventDefault();
              choose(choice);
            });
            return item;
          })
        );
        field.setAttribute('aria-activedescendant', `workspace-mention-${chosen}`);
        const place = field.getBoundingClientRect();
        const below = place.bottom + 4 + list.offsetHeight <= window.innerHeight;
        list.style.left = `${Math.min(place.left, window.innerWidth - list.offsetWidth - 8)}px`;
        list.style.top = `${below ? place.bottom + 4 : Math.max(6, place.top - list.offsetHeight - 4)}px`;
        list.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
      }
      function search() {
        const words = asked();
        found = words === null ? [] : choices(words, workspace, pageId);
        chosen = 0;
        if (found.length) draw();
        else close();
      }
      function useKey(event) {
        if (!['ArrowDown', 'ArrowUp', 'Enter', 'Tab', 'Escape'].includes(event.key)) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (event.key === 'Escape') close();
        else if (event.key === 'Enter' || event.key === 'Tab') choose(found[chosen]);
        else {
          chosen = (chosen + (event.key === 'ArrowDown' ? 1 : found.length - 1)) % found.length;
          draw();
        }
      }
      field.addEventListener('keydown', useKey, true);
      field.addEventListener('input', search);
      field.addEventListener('blur', close);
      search();
    }
  }

  // The names are drawn over the same words in the field, so nothing moves. They step aside while the line is being written.
  function colour(field, { workspace, openPage }) {
    const parts = links.segments(field.value, workspace);
    if (!parts.some(part => part.kind)) return;
    const look = getComputedStyle(field);
    const over = make(
      'div',
      { className: 'workspace-mentions' },
      parts.map(part => {
        if (!part.kind) return part.text;
        const name = make(part.kind === 'page' ? 'button' : 'span', {
          text: part.text,
          className: `workspace-mention is-${part.kind}`
        });
        if (part.kind === 'page') {
          name.type = 'button';
          name.title = `Open ${part.text.slice(1)}`;
          name.addEventListener('click', () => openPage(part.id));
        }
        return name;
      })
    );
    for (const property of ['font', 'letterSpacing', 'lineHeight', 'padding', 'textAlign']) over.style[property] = look[property];
    over.style.whiteSpace = field.tagName === 'INPUT' ? 'pre' : 'pre-wrap';
    const both = make('div', { className: 'workspace-writing' });
    field.replaceWith(both);
    both.append(field, over);
  }

  return Object.freeze({ listen, colour });
})();
