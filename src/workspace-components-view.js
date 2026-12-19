// Draws voting tables, progress trackers, boards and code in a page.
window.BrightdeskWorkspaceComponents = (() => {
  'use strict';

  const CARD = 'application/x-brightdesk-card';
  const NAME = 'brightdesk-workspace-name';
  const parts = window.BrightdeskWorkspaceParts;
  const { make, icon, showMessage } = window.BrightdeskFrame;

  // The name that stands beside votes and comments on this computer.
  const me = () => localStorage.getItem(NAME)?.trim() || 'Me';
  const setMe = name => localStorage.setItem(NAME, name.trim().slice(0, 120));

  function press(caption, drawing, action, more = {}) {
    const part = make('button', { type: 'button', className: 'workspace-tiny', title: caption, ...more }, [icon(drawing, 14)]);
    part.setAttribute('aria-label', caption);
    part.addEventListener('click', action);
    return part;
  }
  // Words are kept without drawing the page again, so a click on the next button is never lost.
  function field(caption, value, keep, more = {}) {
    const part = make('input', {
      type: 'text',
      value,
      maxLength: 1000,
      ...more
    });
    part.setAttribute('aria-label', caption);
    part.addEventListener('change', () => keep(part.value));
    return part;
  }
  const addRow = (caption, action) => {
    const part = make('button', { type: 'button', className: 'workspace-add-row' }, [icon('plus', 14), caption]);
    part.addEventListener('click', action);
    return part;
  };
  const heads = names => make('tr', {}, [...names.map(text => make('th', { text })), make('th')]);

  function voting({ data, set, quiet }) {
    const { rows } = data();
    const best = parts.leading(rows);
    const write = (id, name) => value =>
      quiet({
        rows: data().rows.map(row => (row.id === id ? { ...row, [name]: value } : row))
      });
    const lines = rows.map(({ id, idea, pros, cons, votes }, index) => {
      const mine = votes.includes(me());
      const vote = make(
        'button',
        {
          type: 'button',
          className: 'workspace-vote',
          title: votes.length ? votes.join(', ') : 'No votes yet'
        },
        [icon('vote', 15), String(votes.length)]
      );
      vote.setAttribute('aria-pressed', String(mine));
      vote.setAttribute('aria-label', `Vote for ${idea || `idea ${index + 1}`}, ${votes.length} ${votes.length === 1 ? 'vote' : 'votes'}`);
      vote.dataset.spot = `vote-${id}`;
      vote.addEventListener('click', () => set({ rows: parts.vote(data().rows, id, me()) }, `vote-${id}`));
      const what = `idea ${index + 1}`;
      return make('tr', { className: best.includes(id) ? 'is-best' : '' }, [
        make('td', {}, [
          field(`Name of ${what}`, idea, write(id, 'idea'), {
            placeholder: 'An idea'
          })
        ]),
        make('td', {}, [
          field(`For ${what}`, pros, write(id, 'pros'), {
            placeholder: 'What speaks for it'
          })
        ]),
        make('td', {}, [
          field(`Against ${what}`, cons, write(id, 'cons'), {
            placeholder: 'What speaks against it'
          })
        ]),
        make('td', {}, [vote]),
        make('td', {}, [press(`Delete ${what}`, 'close', () => set({ rows: data().rows.filter(row => row.id !== id) }))])
      ]);
    });
    const add = addRow('Add an idea', () => {
      const id = parts.newId();
      set({ rows: [...data().rows, { id, idea: '', votes: [] }] }, `Name of idea ${data().rows.length + 1}`);
    });
    const name = field('Vote as', me(), value => {
      setMe(value);
      set(data());
    });
    name.maxLength = 120;
    return make('div', { className: 'workspace-part is-voting' }, [
      make('table', {}, [make('thead', {}, [heads(['Idea', 'Pros', 'Cons', 'Votes'])]), make('tbody', {}, lines)]),
      make('footer', {}, [add, make('label', {}, ['Vote as', name])])
    ]);
  }

  function tracker({ data, set, quiet }) {
    const { rows } = data();
    const put = (id, name, value) => ({
      rows: data().rows.map(row => (row.id === id ? { ...row, [name]: value } : row))
    });
    const done = parts.isDone(rows);
    const today = new Date().toLocaleDateString('en-CA');
    const lines = rows.map(({ id, text, who, date, state }, index) => {
      const what = `task ${index + 1}`;
      const pick = make(
        'select',
        { className: `workspace-state is-${state}` },
        parts.STATES.map(([value, caption]) => make('option', { value, text: caption }))
      );
      pick.value = state;
      pick.setAttribute('aria-label', `Progress of ${text || what}`);
      pick.dataset.spot = `state-${id}`;
      pick.addEventListener('change', () => set(put(id, 'state', pick.value), `state-${id}`));
      const when = field(`Date of ${what}`, date, value => set(put(id, 'date', value)), { type: 'date' });
      when.classList.toggle('is-late', Boolean(date) && date < today && state !== 'done');
      return make('tr', { className: state === 'done' ? 'is-done' : '' }, [
        make('td', {}, [field(`Name of ${what}`, text, value => quiet(put(id, 'text', value)), { placeholder: 'What has to be done' })]),
        make('td', {}, [field(`Who does ${what}`, who, value => quiet(put(id, 'who', value)), { placeholder: 'Who', maxLength: 120 })]),
        make('td', {}, [when]),
        make('td', {}, [pick]),
        make('td', {}, [press(`Delete ${what}`, 'close', () => set({ rows: data().rows.filter(row => row.id !== id) }))])
      ]);
    });
    const bar = make('div', { className: 'workspace-progress' }, [make('i')]);
    bar.firstChild.style.width = `${rows.length ? (done / rows.length) * 100 : 0}%`;
    const add = addRow('Add a task', () => set({ rows: [...data().rows, { id: parts.newId(), text: '' }] }, `Name of task ${data().rows.length + 1}`));
    return make('div', { className: 'workspace-part is-tracker' }, [
      make('header', {}, [bar, make('span', { text: `${done} of ${rows.length} done` })]),
      make('table', {}, [make('thead', {}, [heads(['Task', 'Who', 'When', 'Progress'])]), make('tbody', {}, lines)]),
      make('footer', {}, [add])
    ]);
  }

  function board({ data, set, quiet }) {
    const { columns, cards } = data();
    const putCard = (id, patch) => ({
      ...data(),
      cards: data().cards.map(card => (card.id === id ? { ...card, ...patch } : card))
    });
    const move = (id, columnId, beforeId) => set(parts.moveCard(data(), id, columnId, beforeId), `card-${id}`);
    const take = (place, action) => {
      place.addEventListener('dragover', event => {
        if (!event.dataTransfer.types.includes(CARD)) return;
        event.preventDefault();
        event.stopPropagation();
        place.classList.add('is-over');
      });
      place.addEventListener('dragleave', event => place.contains(event.relatedTarget) || place.classList.remove('is-over'));
      place.addEventListener('drop', event => {
        place.classList.remove('is-over');
        const id = event.dataTransfer.getData(CARD);
        // A card of another board stays where it is.
        if (!cards.some(card => card.id === id)) return;
        event.preventDefault();
        event.stopPropagation();
        action(id);
      });
    };
    const drawCard = (card, at) => {
      const words = make('textarea', {
        value: card.text,
        rows: 1,
        maxLength: 1000,
        placeholder: 'What is it about?'
      });
      words.setAttribute('aria-label', `Card in ${columns[at].name}`);
      words.dataset.spot = `card-${card.id}`;
      words.addEventListener('change', () => quiet(putCard(card.id, { text: words.value })));
      const who = field('Who', card.who, value => quiet(putCard(card.id, { who: value })), { placeholder: 'Who', maxLength: 120 });
      const part = make('article', { className: 'workspace-card', draggable: true }, [
        words,
        make('div', {}, [
          who,
          press('Move left', 'forward', () => move(card.id, columns[at - 1].id), {
            disabled: !columns[at - 1],
            className: 'workspace-tiny is-back'
          }),
          press('Move right', 'forward', () => move(card.id, columns[at + 1].id), { disabled: !columns[at + 1] }),
          press('Delete card', 'close', () =>
            set({
              ...data(),
              cards: data().cards.filter(other => other.id !== card.id)
            })
          )
        ])
      ]);
      // Choosing words in a card is not dragging the card.
      part.addEventListener('mousedown', event => {
        part.draggable = !event.target.closest('input, textarea');
      });
      part.addEventListener('dragstart', event => {
        event.stopPropagation();
        event.dataTransfer.setData(CARD, card.id);
      });
      take(part, id => move(id, card.columnId, card.id));
      return part;
    };
    const drawColumn = (column, at) => {
      const own = cards.filter(card => card.columnId === column.id);
      const name = field(
        `Name of column ${at + 1}`,
        column.name,
        value =>
          quiet({
            ...data(),
            columns: data().columns.map(other => (other.id === column.id ? { ...other, name: value } : other))
          }),
        { maxLength: 120 }
      );
      const remove = press(`Delete column ${column.name}`, 'close', () => {
        if (own.length && !window.confirm(`Delete the column ${column.name} and its ${own.length} ${own.length === 1 ? 'card' : 'cards'}?`)) return;
        set({
          columns: data().columns.filter(other => other.id !== column.id),
          cards: data().cards.filter(card => card.columnId !== column.id)
        });
      });
      remove.disabled = columns.length === 1;
      const part = make('section', { className: 'workspace-column' }, [
        make('header', {}, [name, make('span', { text: String(own.length) }), remove]),
        ...own.map(card => drawCard(card, at)),
        addRow('Add a card', () => {
          const id = parts.newId();
          set(
            {
              ...data(),
              cards: [...data().cards, { id, columnId: column.id, text: '' }]
            },
            `card-${id}`
          );
        })
      ]);
      take(part, id => move(id, column.id));
      return part;
    };
    const add = press(
      'Add a column',
      'plus',
      () =>
        set(
          {
            ...data(),
            columns: [...data().columns, { id: parts.newId(), name: 'New column' }]
          },
          `Name of column ${columns.length + 1}`
        ),
      { className: 'workspace-tiny workspace-add-column' }
    );
    return make('div', { className: 'workspace-part is-board' }, [...columns.map(drawColumn), add]);
  }

  function code({ data, set, words, quietWords }) {
    const { language } = data();
    const show = make('pre');
    show.setAttribute('aria-hidden', 'true');
    const box = make('textarea', {
      value: words(),
      maxLength: 10000,
      spellcheck: false,
      rows: 1,
      placeholder: 'Write or paste code'
    });
    box.setAttribute('aria-label', 'Code');
    box.dataset.spot = 'code';
    const colour = () =>
      show.replaceChildren(...parts.colour(box.value, language).map(({ text, kind }) => (kind ? make('i', { className: `is-${kind}`, text }) : text)), '\n');
    colour();
    box.addEventListener('input', colour);
    box.addEventListener('change', () => quietWords(box.value));
    box.addEventListener('keydown', event => {
      // Tab moves the code in. Escape and then Tab goes on to the next part of the page.
      if (event.key === 'Escape') box.dataset.leave = 'yes';
      else if (event.key !== 'Tab') delete box.dataset.leave;
      if (event.key !== 'Tab' || event.shiftKey || box.dataset.leave) return;
      event.preventDefault();
      document.execCommand('insertText', false, '  ');
    });
    const pick = make(
      'select',
      {},
      parts.LANGUAGES.map(([id, caption]) => make('option', { value: id, text: caption }))
    );
    pick.value = language;
    pick.setAttribute('aria-label', 'Language');
    pick.dataset.spot = 'language';
    pick.addEventListener('change', () => set({ language: pick.value }, 'language'));
    const copy = press('Copy the code', 'copy', () =>
      navigator.clipboard.writeText(box.value).then(
        () => showMessage('Code copied'),
        () => {
          box.select();
          document.execCommand('copy');
          showMessage('Code copied');
        }
      )
    );
    return make('div', { className: 'workspace-part is-code' }, [make('header', {}, [pick, copy]), make('div', {}, [show, box])]);
  }

  const DRAW = { voting, tracker, board, code };
  // ui.change draws the page again, ui.quiet only keeps what is already on the screen.
  function draw(block, ui) {
    const { id, type } = block;
    const now = () =>
      ui()
        .page()
        .blocks.find(item => item.id === id);
    const keep = patch => (api, workspace, pageId) => api.updateBlock(workspace, pageId, id, patch);
    return DRAW[type]({
      data: () => now().data,
      words: () => now().content,
      quiet: data => ui().quiet(keep({ data })),
      quietWords: content => ui().quiet(keep({ content })),
      set(data, spot) {
        ui().change(keep({ data }));
        if (!spot) return;
        const card = document.querySelector(`#workspace-block-list [data-block-id="${CSS.escape(id)}"]`);
        card?.querySelector(`[data-spot="${CSS.escape(spot)}"], [aria-label="${CSS.escape(spot)}"]`)?.focus();
      }
    });
  }

  return Object.freeze({ draw, me, setMe, press });
})();
