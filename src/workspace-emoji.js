// Choosing an emoji: a window with all of them, and a short list that opens after a colon.
window.BrightdeskWorkspaceEmoji = (() => {
  'use strict';

  const extras = window.BrightdeskWorkspaceExtras;
  const { groups } = window.BrightdeskEmojiList;
  const { make, dialog } = window.BrightdeskFrame;
  const RECENT = 'brightdesk-workspace-emojis';
  const every = groups.flatMap(group => group.list);

  function recent() {
    try {
      const kept = JSON.parse(localStorage.getItem(RECENT) || '[]');
      return Array.isArray(kept) ? every.filter(item => kept.includes(item.sign)).sort((one, two) => kept.indexOf(one.sign) - kept.indexOf(two.sign)) : [];
    } catch {
      return [];
    }
  }
  function remember(sign) {
    const next = [sign, ...recent().map(item => item.sign)].filter((other, at, all) => all.indexOf(other) === at);
    localStorage.setItem(RECENT, JSON.stringify(next.slice(0, 24)));
  }

  function open({ title = 'Emojis', pick, more = [] }) {
    const search = make('input', {
      type: 'search',
      placeholder: 'Search, for example cake'
    });
    search.setAttribute('aria-label', 'Search emojis');
    const list = make('div', { className: 'workspace-emojis' });
    const said = make('small', { text: 'Choose one to add it.' });
    const tabs = make('div', { className: 'workspace-emoji-tabs' });
    const show = (items, words) => {
      list.replaceChildren(
        ...items.slice(0, 400).map(({ sign, name }) => {
          const button = make('button', {
            type: 'button',
            text: sign,
            title: name
          });
          button.setAttribute('aria-label', name);
          button.addEventListener('mouseenter', () => (said.textContent = name));
          button.addEventListener('focus', () => (said.textContent = name));
          button.addEventListener('click', () => {
            remember(sign);
            box.close();
            pick(sign);
          });
          return button;
        })
      );
      said.textContent = items.length ? 'Choose one to add it.' : words;
    };
    const press = tab => [...tabs.children].forEach(other => other.setAttribute('aria-pressed', String(other === tab)));
    const own = recent();
    for (const { name, list: items } of [...(own.length ? [{ name: 'Recent', list: own }] : []), ...groups]) {
      const tab = make('button', { type: 'button', text: name });
      tab.addEventListener('click', () => {
        search.value = '';
        press(tab);
        show(items);
      });
      tabs.append(tab);
    }
    search.addEventListener('input', () => {
      if (!search.value.trim()) return tabs.firstChild.click();
      press(null);
      return show(extras.findEmojis(every, search.value), 'No emoji by that name.');
    });
    search.addEventListener('keydown', event => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      if (search.value.trim()) list.querySelector('button')?.click();
    });
    // The arrows go from one emoji to the next.
    list.addEventListener('keydown', event => {
      const row = Math.max(1, Math.floor(list.clientWidth / 40));
      const by = {
        ArrowRight: 1,
        ArrowLeft: -1,
        ArrowDown: row,
        ArrowUp: -row
      }[event.key];
      if (!by) return;
      event.preventDefault();
      const all = [...list.children];
      all[all.indexOf(document.activeElement) + by]?.focus();
    });
    const box = dialog({
      title,
      content: [search, tabs, list, said, ...more.map(make_ => make_(() => box.close()))]
    });
    box.classList.add('is-emojis');
    tabs.firstChild.click();
    search.focus();
    return box;
  }

  // ":cak" in a line offers emojis by that name.
  let shown = null;
  function listen(field, write) {
    const asked = () => (field.selectionStart === field.selectionEnd ? extras.askedEmoji(field.value.slice(0, field.selectionStart)) : null);
    field.addEventListener('input', () => {
      if (!shown && asked() !== null) show();
    });
    function show() {
      const list = make('div', {
        className: 'workspace-slash',
        popover: 'manual'
      });
      list.setAttribute('role', 'listbox');
      list.setAttribute('aria-label', 'Emojis');
      document.body.append(list);
      list.showPopover();
      shown = list;
      let found = [];
      let chosen = 0;
      const close = () => {
        list.remove();
        shown = null;
        field.removeEventListener('keydown', useKey, true);
        field.removeEventListener('input', search);
        field.removeEventListener('blur', close);
        field.removeAttribute('aria-activedescendant');
      };
      const choose = ({ sign }) => {
        const end = field.selectionStart;
        const start = end - asked().length - 1;
        close();
        remember(sign);
        write(sign, start, end);
      };
      function drawList() {
        list.replaceChildren(
          make('b', { text: 'Emojis' }),
          ...found.map((item, at) => {
            const line = make('div', { id: `workspace-emoji-${at}` }, [make('span', { className: 'workspace-sign', text: item.sign }), item.name]);
            line.setAttribute('role', 'option');
            line.setAttribute('aria-selected', String(at === chosen));
            line.addEventListener('mousedown', event => {
              event.preventDefault();
              choose(item);
            });
            return line;
          })
        );
        field.setAttribute('aria-activedescendant', `workspace-emoji-${chosen}`);
        const place = field.getBoundingClientRect();
        const isBelow = place.bottom + 4 + list.offsetHeight <= window.innerHeight;
        list.style.left = `${Math.min(place.left, window.innerWidth - list.offsetWidth - 8)}px`;
        list.style.top = `${isBelow ? place.bottom + 4 : Math.max(6, place.top - list.offsetHeight - 4)}px`;
      }
      function search() {
        const words = asked();
        found = words === null ? [] : extras.findEmojis(every, words).slice(0, 7);
        chosen = 0;
        if (found.length) drawList();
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
          drawList();
        }
      }
      field.addEventListener('keydown', useKey, true);
      field.addEventListener('input', search);
      field.addEventListener('blur', close);
      search();
    }
  }

  return Object.freeze({ open, listen });
})();
