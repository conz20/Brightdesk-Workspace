// Page icons, covers, favourites, finding words in a page, the table of contents and pieces shown on several pages.
window.BrightdeskWorkspaceLooks = (() => {
  'use strict';

  const extras = window.BrightdeskWorkspaceExtras;
  const emoji = window.BrightdeskWorkspaceEmoji;
  const pictures = window.BrightdeskWorkspacePictures;
  const { make, icon, menu, dialog, showMessage } = window.BrightdeskFrame;
  const { press } = window.BrightdeskWorkspaceComponents;
  const $ = id => document.getElementById(id);
  let ui = null;
  let looks = null;
  let sign = null;
  let favourites = null;

  const list = () => $('workspace-block-list');
  const cardOf = id => list().querySelector(`[data-block-id="${CSS.escape(id)}"]`);
  const isOpen = () => !$('workspace-content').hidden;
  const set = patch => ui().change((api, workspace, pageId) => api.setLooks(workspace, pageId, patch));
  const button = (caption, drawing, action) => {
    const part = make('button', { type: 'button' }, [icon(drawing, 15), caption]);
    part.addEventListener('click', () => action(part));
    return part;
  };

  /* ---------- icon and cover ---------- */
  function chooseIcon() {
    const more = ui().page().icon
      ? [
          close => {
            const part = button('No icon', 'close', () => {
              close();
              set({ icon: '' });
            });
            part.className = 'workspace-no-icon';
            return part;
          }
        ]
      : [];
    emoji.open({
      title: 'Icon of this page',
      pick: chosen => set({ icon: chosen }),
      more
    });
  }
  function chooseCover() {
    const now = ui().page().cover;
    const problem = make('p', { className: 'bd-problem' });
    problem.setAttribute('role', 'alert');
    const tiles = extras.COVERS.map(([id, name, look]) => {
      const tile = make('button', {
        type: 'button',
        className: `workspace-cover is-${id}`,
        text: name
      });
      if (look) tile.style.backgroundImage = look;
      tile.setAttribute('aria-pressed', String(now ? now.id === id : id === 'hills'));
      tile.addEventListener('click', () => {
        set({ cover: id === 'hills' ? null : { kind: 'drawn', id } });
        tiles.forEach(other => other.setAttribute('aria-pressed', String(other === tile)));
      });
      return tile;
    });
    const photo = make('input', {
      type: 'file',
      accept: 'image/png,image/jpeg,image/gif,image/webp'
    });
    photo.setAttribute('aria-label', 'A photo of your own');
    photo.addEventListener('change', async () => {
      if (!photo.files[0]) return;
      problem.textContent = '';
      try {
        const picture = await pictures.keep(photo.files[0]);
        set({ cover: { kind: 'photo', picture } });
        box.close();
      } catch (error) {
        problem.textContent = error.message;
      }
    });
    const box = dialog({
      title: 'Cover of this page',
      content: [make('div', { className: 'workspace-covers' }, tiles), make('label', {}, ['A photo of your own', photo]), problem]
    });
  }
  async function showCover(page) {
    const content = $('workspace-content');
    const { cover } = page;
    content.classList.toggle('no-cover', cover?.id === 'none');
    let look = cover?.kind === 'drawn' ? extras.COVERS.find(([id]) => id === cover.id)[2] : '';
    if (cover?.kind === 'photo') {
      const address = pictures.shown(cover.picture.id) || (await pictures.url(cover.picture.id).catch(() => ''));
      if (ui().page().id !== page.id) return;
      look = address ? `url("${address}")` : '';
    }
    content.classList.toggle('has-cover', Boolean(look));
    if (look) content.style.setProperty('--cover', look);
    else content.style.removeProperty('--cover');
  }
  function arrangeLooks() {
    const page = ui().page();
    sign.hidden = !page.icon;
    sign.textContent = page.icon || '';
    const star = button(page.favourite ? 'Favourite' : 'Add to favourites', 'star', () => toggleFavourite());
    star.setAttribute('aria-pressed', String(page.favourite === true));
    looks.replaceChildren(button(page.icon ? 'Change icon' : 'Add icon', 'smile', chooseIcon), button('Cover', 'picture', chooseCover), star);
    void showCover(page);
  }

  /* ---------- favourites ---------- */
  function toggleFavourite() {
    const page = ui().page();
    if (!isOpen() || !page) return showMessage('Open a page first');
    set({ favourite: !page.favourite });
    return showMessage(page.favourite ? `${page.title} is no longer a favourite` : `${page.title} is now a favourite`);
  }
  function arrangeSide() {
    const pages = ui().workspace()?.pages || [];
    const own = pages.filter(page => page.favourite);
    favourites.hidden = !own.length;
    favourites.replaceChildren(
      make('div', { className: 'workspace-pages-heading' }, [make('b', { text: 'Favourites' })]),
      ...own.map(page => {
        const part = make(
          'button',
          {
            type: 'button',
            className: 'bd-side-item workspace-favourite',
            title: page.title
          },
          [page.icon ? make('span', { className: 'workspace-sign', text: page.icon }) : icon('star', 15), make('span', { text: page.title })]
        );
        part.classList.toggle('active', isOpen() && ui().page()?.id === page.id);
        part.addEventListener('click', () => ui().openPage(page.id));
        return part;
      })
    );
    document.querySelectorAll('#workspace-page-list .workspace-page-item').forEach(item => {
      const page = pages.find(other => other.id === item.dataset.pageId);
      if (page?.icon) item.prepend(make('span', { className: 'workspace-sign', text: page.icon }));
    });
  }

  /* ---------- table of contents ---------- */
  function drawContents() {
    const lines = extras.contentsOf(ui().page().blocks);
    return make('nav', { className: 'workspace-contents', ariaLabel: 'Table of contents' }, [
      make('b', { text: 'On this page' }),
      ...(lines.length
        ? lines.map(({ id, text }) => {
            const part = make('button', { type: 'button', text });
            part.addEventListener('click', () => window.BrightdeskWorkspaceComments.goTo(id));
            return part;
          })
        : [make('p', { text: 'The headings of this page are listed here.' })])
    ]);
  }

  /* ---------- one piece on several pages ---------- */
  function openShare(part, block) {
    const workspace = ui().workspace();
    const { id: pageId } = ui().page();
    const others = extras.sharedOn(workspace, pageId, block);
    const free = workspace.pages.filter(page => page.id !== pageId && !page.kind && !others.includes(page));
    if (!free.length && !others.length) return showMessage('Make another page first');
    return menu(part, 'Show this on another page', [
      ...free.map(page => ({
        caption: `Show on ${page.title} as well`,
        pick: () =>
          ui().change((api, now) => api.shareBlock(now, pageId, block.id, page.id)) && showMessage(`Also on ${page.title}. A change on one page changes both.`)
      })),
      ...(others.length
        ? [
            {
              caption: 'Make this one separate',
              pick: () => ui().change((api, now) => api.letGoBlock(now, pageId, block.id))
            }
          ]
        : [])
    ]);
  }
  function arrangeShared() {
    const page = ui().page();
    // Found once for the whole page: looking for each block again is slow on a long one.
    const cards = new Map(Array.from(list().children, card => [card.dataset.blockId, card]));
    for (const block of page.blocks) {
      const card = cards.get(block.id);
      if (!card) continue;
      if (block.type !== 'contents')
        card.querySelector('.workspace-block-tools').prepend(press('Show on another page as well', 'link', event => openShare(event.currentTarget, block)));
      const others = extras.sharedOn(ui().workspace(), page.id, block);
      if (!others.length) continue;
      card.classList.add('is-shared');
      card.append(
        make('small', { className: 'workspace-shared' }, [
          icon('link', 13),
          'The same on',
          ...others.map(other => {
            const part = make('button', { type: 'button', text: other.title });
            part.addEventListener('click', () => ui().openPage(other.id));
            return part;
          })
        ])
      );
    }
  }

  /* ---------- finding words ---------- */
  let find = null;
  let places = [];
  let here = 0;
  const unmark = () =>
    list()
      .querySelectorAll('.workspace-found')
      .forEach(part => part.remove());
  // The marks lie over the words of the field, because a field cannot colour some of its words.
  function mark(field, own) {
    const card = field.closest('.workspace-block');
    const look = getComputedStyle(field);
    const over = make('div', { className: 'workspace-found' });
    over.setAttribute('aria-hidden', 'true');
    let from = 0;
    for (const { range, at } of own) {
      over.append(
        field.value.slice(from, range[0]),
        make('mark', {
          text: field.value.slice(...range),
          className: at === here ? 'is-here' : ''
        })
      );
      [, from] = range;
    }
    over.append(field.value.slice(from));
    for (const property of ['font', 'letterSpacing', 'lineHeight', 'padding', 'textAlign', 'borderWidth']) over.style[property] = look[property];
    const [outer, inner] = [card.getBoundingClientRect(), field.getBoundingClientRect()];
    Object.assign(over.style, {
      left: `${inner.left - outer.left}px`,
      top: `${inner.top - outer.top}px`,
      width: `${inner.width}px`,
      height: `${inner.height}px`,
      whiteSpace: field.tagName === 'INPUT' ? 'pre' : 'pre-wrap'
    });
    // Words in a field of one line sit in its middle.
    if (field.tagName === 'INPUT')
      over.style.lineHeight = `${inner.height - parseFloat(look.paddingTop) - parseFloat(look.paddingBottom) - 2 * parseFloat(look.borderTopWidth || 0)}px`;
    card.append(over);
  }
  function search({ isMoving = false } = {}) {
    unmark();
    if (!find || find.hidden) return;
    const words = find.querySelector('input').value;
    const fields = [...list().querySelectorAll('.workspace-block :is(input[type="text"], textarea)')].filter(
      field => !field.closest('.workspace-check-add') && field.getAttribute('aria-label') !== 'Vote as'
    );
    places = list().hidden ? [] : fields.flatMap(field => extras.placesOf(field.value, words).map(range => ({ field, range })));
    here = places.length ? Math.min(here, places.length - 1) : 0;
    find.querySelector('span').textContent = words.trim() ? (places.length ? `${here + 1} of ${places.length}` : 'Not found') : '';
    find.querySelectorAll('.is-step').forEach(part => (part.disabled = !places.length));
    const now = places[here];
    if (now && isMoving) {
      const card = now.field.closest('.workspace-block');
      // Opening a folded section draws the page again, and that comes back here.
      if (card.hidden) return window.BrightdeskWorkspaceComments.goTo(card.dataset.blockId);
      now.field.scrollIntoView({ block: 'nearest' });
      card.scrollIntoView({ block: 'nearest' });
    }
    for (const field of new Set(places.map(place => place.field)))
      if (!field.closest('.workspace-block').hidden)
        mark(
          field,
          places.map((place, at) => ({ ...place, at })).filter(place => place.field === field)
        );
  }
  function step(by) {
    if (!places.length) return;
    here = (here + by + places.length) % places.length;
    search({ isMoving: true });
  }
  function closeFind() {
    const now = places[here];
    unmark();
    find.hidden = true;
    if (!now) return;
    now.field.focus();
    now.field.setSelectionRange(...now.range);
  }
  function openFind() {
    if (!isOpen() || list().hidden) return showMessage('Open a page first');
    const box = find.querySelector('input');
    const { activeElement: field } = document;
    const chosen = list().contains(field) && typeof field.selectionStart === 'number' ? field.value.slice(field.selectionStart, field.selectionEnd) : '';
    if (chosen && chosen.length < 100 && !chosen.includes('\n')) box.value = chosen;
    find.hidden = false;
    here = 0;
    box.focus();
    box.select();
    return search({ isMoving: true });
  }
  function makeFind() {
    const box = make('input', {
      type: 'search',
      placeholder: 'Find in this page'
    });
    box.setAttribute('aria-label', 'Find in this page');
    box.addEventListener('input', () => {
      here = 0;
      search({ isMoving: true });
    });
    const count = make('span');
    count.setAttribute('role', 'status');
    const move = (caption, drawing, by) =>
      press(caption, drawing, () => step(by), {
        className: 'workspace-tiny is-step'
      });
    const bar = make('div', { className: 'workspace-find', hidden: true }, [
      icon('find', 15),
      box,
      count,
      move('The one before', 'up', -1),
      move('The next one', 'down', 1),
      press('Close', 'close', closeFind)
    ]);
    bar.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeFind();
      } else if (event.key === 'Enter' && event.target === box) {
        event.preventDefault();
        step(event.shiftKey ? -1 : 1);
      }
    });
    return bar;
  }

  /* ---------- an emoji where the cursor was ---------- */
  let last = null;
  const fieldsOf = card => [...card.querySelectorAll('input[type="text"], textarea')];
  function remember(event) {
    const card = event.target.closest('[data-block-id]');
    if (!card || typeof event.target.selectionStart !== 'number') return;
    last = {
      id: card.dataset.blockId,
      at: fieldsOf(card).indexOf(event.target),
      start: event.target.selectionStart,
      end: event.target.selectionEnd,
      pageId: ui().page().id
    };
  }
  function writeIn(field, words, start, end) {
    const card = field.closest('[data-block-id]');
    const { blockId } = card.dataset;
    const at = fieldsOf(card).indexOf(field);
    const fit = field.value.length - (end - start) + words.length;
    if (field.maxLength > 0 && fit > field.maxLength) return showMessage('This line is full');
    field.setRangeText(words, start, end, 'end');
    if (field.dataset.spot === 'code') field.dispatchEvent(new Event('input', { bubbles: true }));
    field.dispatchEvent(new Event('change', { bubbles: true }));
    const next = cardOf(blockId) && fieldsOf(cardOf(blockId))[at];
    next?.focus();
    next?.setSelectionRange(start + words.length, start + words.length);
    return undefined;
  }
  function openEmojis() {
    if (!isOpen() || list().hidden) return showMessage('Open a page first');
    // The cursor may still be in the line when the button is pressed.
    if (list().contains(document.activeElement)) remember({ target: document.activeElement });
    const place = last;
    return emoji.open({
      pick(chosen) {
        const card = place?.pageId === ui().page().id && cardOf(place.id);
        const field = card && fieldsOf(card)[place.at];
        if (field) return writeIn(field, chosen, Math.min(place.start, field.value.length), Math.min(place.end, field.value.length));
        return ui().change((api, workspace, pageId) =>
          api.addBlock(workspace, pageId, {
            type: 'paragraph',
            content: chosen
          })
        );
      }
    });
  }

  /* ---------- putting it together ---------- */
  function setUp(panel, getUi) {
    ui = getUi;
    find = makeFind();
    panel.querySelector('.workspace-main').prepend(find);
    sign = make('button', {
      type: 'button',
      className: 'workspace-page-icon',
      title: 'Change the icon'
    });
    sign.setAttribute('aria-label', 'Change the icon of this page');
    sign.addEventListener('click', chooseIcon);
    looks = make('div', { className: 'workspace-page-looks' });
    $('workspace-page-title').before(sign, looks);
    favourites = make('section', {
      className: 'workspace-favourites',
      hidden: true
    });
    $('workspace-pages-section').before(favourites);
    list().addEventListener('focusout', remember);
    list().addEventListener('input', () => find.hidden || search());
    new ResizeObserver(() => find.hidden || search()).observe(list());
  }
  function arrange() {
    arrangeSide();
    const isPage = isOpen() && Boolean(ui().page());
    sign.hidden = !isPage;
    looks.hidden = !isPage;
    if (isPage) arrangeLooks();
    if (!isPage || list().hidden) {
      find.hidden = true;
      return;
    }
    arrangeShared();
    list()
      .querySelectorAll('.workspace-block-content')
      .forEach(field => emoji.listen(field, (chosen, start, end) => writeIn(field, chosen, start, end)));
    search();
  }

  return Object.freeze({
    setUp,
    arrange,
    drawContents,
    openFind,
    openEmojis,
    toggleFavourite,
    chooseCover,
    chooseIcon
  });
})();
