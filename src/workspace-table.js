// Draws a table that can be sorted and filtered, with formulas and totals.
window.BrightdeskWorkspaceTable = (() => {
  'use strict';

  const extras = window.BrightdeskWorkspaceExtras;
  const { make, icon, menu, dialog, showMessage } = window.BrightdeskFrame;

  function draw(block, ui) {
    const { id } = block;
    const now = () =>
      ui()
        .page()
        .blocks.find(item => item.id === id);
    const keep = patch => (api, workspace, pageId) => api.updateBlock(workspace, pageId, id, patch);
    const fields = new Map();
    function set(patch, spot) {
      ui().change(keep(patch));
      if (spot) document.querySelector(`#workspace-block-list [data-block-id="${CSS.escape(id)}"] [data-spot="${spot}"]`)?.focus();
    }
    const at = (list, column, value) => now().rows[0].map((_, index) => (index === column ? value : list?.[index] || null));

    const shown = extras.table(block);
    const sums = make('tr');
    // Words are kept without drawing the page again, so the next cell keeps the cursor. Only what is worked out changes.
    function refresh() {
      const all = extras.table({ ...now(), filters: [] });
      [all.head, ...all.rows.map(row => row.values)].forEach((values, row) =>
        values.forEach((value, column) => {
          const field = fields.get(`${row}-${column}`);
          if (field && field !== document.activeElement) field.value = value;
        })
      );
      const { totals } = extras.table(now());
      sums.replaceChildren(...(totals || []).map(total => make('td', { text: extras.totalWords(total) })), ...(totals ? [make('td')] : []));
    }
    function cell(row, column, value) {
      const raw = () => now()?.rows[row]?.[column];
      const field = make('input', { type: 'text', value, maxLength: 1000 });
      const name = block.rows[0][column] || `Column ${column + 1}`;
      field.setAttribute('aria-label', row ? `${name}, row ${row}` : `Heading ${column + 1}`);
      field.dataset.spot = `${row}-${column}`;
      fields.set(field.dataset.spot, field);
      const commit = () => {
        if (raw() === undefined || field.value === raw() || (extras.isFormula(raw()) && field.value === value && document.activeElement !== field)) return;
        ui().quiet(
          keep({
            rows: now().rows.map((line, index) => (index === row ? line.map((text, other) => (other === column ? field.value : text)) : line))
          })
        );
      };
      field.addEventListener('focus', () => {
        if (extras.isFormula(raw())) field.value = raw();
      });
      field.addEventListener('change', commit);
      field.addEventListener('blur', () => {
        if (field.value !== raw()) commit();
        setTimeout(() => field.isConnected && refresh());
      });
      field.addEventListener('keydown', event => {
        const { rows } = now();
        const isLast = row === rows.length - 1;
        if (event.key === 'Enter' && !event.isComposing) {
          event.preventDefault();
          const below = shown.rows.find(line => line.at > row);
          if (below) fields.get(`${below.at}-${column}`).focus();
          else field.blur();
        }
        // Tab in the last cell adds a row, as it does in other tables.
        if (event.key !== 'Tab' || event.shiftKey || !isLast || column !== rows[0].length - 1) return;
        event.preventDefault();
        commit();
        addRow(0);
      });
      return field;
    }
    const addRow = column => set({ rows: [...now().rows, now().rows[0].map(() => '')] }, `${now().rows.length}-${column}`);

    function choose(column) {
      const values = extras.valuesIn(now().rows, column);
      if (!values.length) return showMessage('This column is still empty');
      const kept = now().filters?.[column];
      const boxes = values.map(value => {
        const box = make('input', {
          type: 'checkbox',
          checked: !kept || kept.includes(value)
        });
        return {
          value,
          box,
          line: make('label', { className: 'workspace-value' }, [box, value])
        };
      });
      const all = make('input', { type: 'checkbox', checked: !kept });
      all.addEventListener('change', () => boxes.forEach(({ box }) => (box.checked = all.checked)));
      return dialog({
        title: `Show rows by ${now().rows[0][column] || 'this column'}`,
        content: [
          make('div', { className: 'workspace-values' }, [
            make('label', { className: 'workspace-value' }, [all, 'All of them']),
            ...boxes.map(({ line }) => line)
          ])
        ],
        action: 'Show',
        onAction() {
          const chosen = boxes.filter(({ box }) => box.checked).map(({ value }) => value);
          if (!chosen.length) return 'Choose at least one.';
          set({
            filters: at(now().filters, column, chosen.length === values.length ? null : chosen)
          });
          return undefined;
        }
      });
    }
    function openMenu(button, column) {
      const total = now().totals?.[column];
      menu(button, 'This column', [
        {
          caption: 'Sort up',
          pick: () => set({ rows: extras.sortRows(now().rows, column) })
        },
        {
          caption: 'Sort down',
          pick: () => set({ rows: extras.sortRows(now().rows, column, true) })
        },
        {
          caption: 'Choose which rows to show…',
          current: Boolean(now().filters?.[column]),
          pick: () => choose(column)
        },
        ...extras.TOTALS.map(([kind, caption]) => ({
          caption: `Total: ${caption.toLowerCase()}`,
          current: total === kind,
          pick: () =>
            set({
              totals: at(now().totals, column, total === kind ? '' : kind)
            })
        })),
        {
          caption: 'Delete this column',
          pick() {
            if (now().rows[0].length === 1) return showMessage('A table keeps at least one column');
            if (now().rows.some(row => row[column].trim()) && !window.confirm('Delete this column and what is in it?')) return undefined;
            return set(extras.deleteColumn(now(), column));
          }
        }
      ]);
    }
    const small = (caption, drawing, className, action) => {
      const button = make('button', { type: 'button', className, title: caption }, [icon(drawing, 13)]);
      button.setAttribute('aria-label', caption);
      button.addEventListener('click', () => action(button));
      return button;
    };

    const head = make('tr', {}, [
      ...shown.head.map((value, column) => {
        const name = value || `column ${column + 1}`;
        const isFiltered = Boolean(block.filters?.[column]);
        return make('th', {}, [
          cell(0, column, value),
          small(`Sort, filter and total ${name}`, isFiltered ? 'filter' : 'down', `workspace-column-menu${isFiltered ? ' is-on' : ''}`, button =>
            openMenu(button, column)
          )
        ]);
      }),
      make('td')
    ]);
    const body = shown.rows.map(({ at: row, values }) =>
      make('tr', {}, [
        ...values.map((value, column) => {
          const part = make('td', {}, [cell(row, column, value)]);
          if (extras.isFormula(block.rows[row][column])) part.className = 'is-worked-out';
          return part;
        }),
        make('td', {}, [small(`Delete row ${row}`, 'close', 'workspace-row-delete', () => set(extras.deleteRow(now(), row)))])
      ])
    );
    refreshSums();
    function refreshSums() {
      if (shown.totals) sums.append(...shown.totals.map(total => make('td', { text: extras.totalWords(total) })), make('td'));
    }
    const plus = (caption, action) => {
      const button = make('button', {
        type: 'button',
        title: caption,
        text: '+'
      });
      button.setAttribute('aria-label', caption);
      button.addEventListener('click', action);
      return button;
    };
    const parts = [
      make('table', {}, [make('thead', {}, [head]), make('tbody', {}, body), make('tfoot', {}, [sums])]),
      plus('Add a column', () => set({ rows: now().rows.map(row => [...row, '']) }, `0-${now().rows[0].length}`)),
      plus('Add a row', () => addRow(0))
    ];
    if (shown.hidden) {
      const all = make('button', {
        type: 'button',
        className: 'workspace-show-all',
        text: `${shown.rows.length} of ${block.rows.length - 1} rows shown. Show all`
      });
      all.addEventListener('click', () => set({ filters: [] }));
      parts.push(all);
    }
    return make('div', { className: 'workspace-table' }, parts);
  }

  return Object.freeze({ draw });
})();
