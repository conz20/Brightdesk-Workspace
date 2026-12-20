// Tables that calculate, the table of contents, one piece on several pages, finding words, emojis, icons and covers.
// Only the rules: nothing is drawn here.
((root, factory) => {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./formula.js'));
  else root.BrightdeskWorkspaceExtras = factory(root.BrightdeskFormula);
})(typeof window === 'undefined' ? globalThis : window, formula => {
  'use strict';

  /* ---------- tables: what a cell shows ---------- */
  const TOTALS = [
    ['sum', 'Sum'],
    ['average', 'Average'],
    ['min', 'Smallest'],
    ['max', 'Largest'],
    ['count', 'Count']
  ];
  const NUMBER = /^-?[$€£¥₹]?\s?-?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?$|^-?\.\d+$/;
  const numberOf = text => {
    const words = String(text).trim();
    return NUMBER.test(words) ? Number(words.replace(/[$€£¥₹,\s]/g, '')) : Number.NaN;
  };
  const letters = column => (column >= 26 ? letters(Math.floor(column / 26) - 1) : '') + String.fromCharCode(65 + (column % 26));
  const isFormula = text => text.trim().startsWith('=');

  // "[Price]" is the cell of the column Price in the same row.
  function grid(rows) {
    const names = rows[0].map(name => name.trim().toLocaleLowerCase());
    return rows.map((row, at) =>
      row.map(text => {
        if (isFormula(text))
          return text.replace(/\[([^\]]+)\]/g, (whole, name) => {
            const column = names.indexOf(name.trim().toLocaleLowerCase());
            return column < 0 ? whole : `${letters(column)}${at + 1}`;
          });
        const number = numberOf(text);
        return Number.isNaN(number) ? text : String(number);
      })
    );
  }
  function shownRows(rows) {
    const cells = grid(rows);
    return rows.map((row, at) => row.map((text, column) => (isFormula(text) ? String(formula.calculateCell(cells, at, column)) : text)));
  }
  function totalOf(kind, values) {
    if (kind === 'count') return values.filter(value => value.trim()).length;
    const numbers = values.map(numberOf).filter(value => !Number.isNaN(value));
    if (!numbers.length) return 0;
    if (kind === 'min') return Math.min(...numbers);
    if (kind === 'max') return Math.max(...numbers);
    const sum = numbers.reduce((all, value) => all + value, 0);
    return Number((kind === 'average' ? sum / numbers.length : sum).toFixed(8));
  }
  const isEmpty = row => row.every(text => !text.trim());

  // The table as it is seen: the rows the filters let through, with what their cells show, and the totals of those rows.
  function table({ rows, filters = [], totals = [] }) {
    const all = shownRows(rows);
    const shown = [];
    all.forEach((values, at) => {
      if (!at) return;
      if (isEmpty(rows[at]) || filters.every((kept, column) => !kept || kept.includes(values[column]))) shown.push({ at, values });
    });
    return {
      head: all[0],
      rows: shown,
      hidden: rows.length - 1 - shown.length,
      totals: totals.some(Boolean)
        ? rows[0].map((_, column) =>
            totals[column]
              ? {
                  kind: totals[column],
                  value: totalOf(
                    totals[column],
                    shown.map(row => row.values[column])
                  )
                }
              : null
          )
        : null
    };
  }
  const totalWords = total =>
    total ? `${TOTALS.find(([kind]) => kind === total.kind)[1]} ${total.value.toLocaleString(undefined, { maximumFractionDigits: 4 })}` : '';
  // For paper, email and looking things up.
  function asRows(block) {
    const { head, rows, totals } = table(block);
    return [head, ...rows.map(row => row.values), ...(totals ? [totals.map(totalWords)] : [])];
  }

  const order = new Intl.Collator(undefined, {
    numeric: true,
    sensitivity: 'base'
  });
  function compare(one, two) {
    const [first, second] = [numberOf(one), numberOf(two)];
    const [isFirst, isSecond] = [!Number.isNaN(first), !Number.isNaN(second)];
    if (isFirst && isSecond) return first - second;
    return isFirst === isSecond ? order.compare(one, two) : isFirst ? -1 : 1;
  }
  const valuesIn = (rows, column) =>
    [
      ...new Set(
        shownRows(rows)
          .slice(1)
          .map(row => row[column])
          .filter(value => value.trim())
      )
    ].sort(compare);

  /* ---------- tables: moving things ---------- */
  // Changes the places a formula names. Names in brackets stay as they are.
  function moveNames(text, one, range) {
    if (!isFormula(text)) return text;
    return text.replace(/\[[^\]]*\]|\b([A-Z]{1,2})(\d+)(?::([A-Z]{1,2})(\d+))?\b/gi, (whole, column, row, lastColumn, lastRow) => {
      if (!column) return whole;
      const from = {
        column: formula.columnIndex(column),
        row: Number(row) - 1
      };
      if (!lastColumn) return place(one(from));
      const both = range(from, {
        column: formula.columnIndex(lastColumn),
        row: Number(lastRow) - 1
      });
      return both ? both.map(place).join(':') : '#REF!';
    });
  }
  const place = at => (at ? `${letters(at.column)}${at.row + 1}` : '#REF!');

  // Empty cells go last whichever way round. A formula goes on naming the cells it named before.
  function sortRows(rows, column, isDown = false) {
    const shown = shownRows(rows);
    const places = rows.slice(1).map((_, index) => index + 1);
    const full = places.filter(at => shown[at][column].trim());
    full.sort((one, two) => (isDown ? -1 : 1) * compare(shown[one][column], shown[two][column]));
    const next = [0, ...full, ...places.filter(at => !shown[at][column].trim())];
    const to = new Map(next.map((from, at) => [from, at]));
    return next.map(from =>
      rows[from].map(text =>
        moveNames(
          text,
          at => ({ ...at, row: to.get(at.row) ?? at.row }),
          (first, last) => [first, last]
        )
      )
    );
  }
  function without(gone, key) {
    const one = at => (at[key] === gone ? null : { ...at, [key]: at[key] > gone ? at[key] - 1 : at[key] });
    const range = (first, last) => {
      const end = last[key] >= gone ? last[key] - 1 : last[key];
      const start = first[key] > gone ? first[key] - 1 : first[key];
      return end < start
        ? null
        : [
            { ...first, [key]: start },
            { ...last, [key]: end }
          ];
    };
    return text => moveNames(text, one, range);
  }
  function deleteRow({ rows }, gone) {
    const follow = without(gone, 'row');
    return {
      rows: rows.filter((_, at) => at !== gone).map(row => row.map(follow))
    };
  }
  function deleteColumn({ rows, totals = [], filters = [] }, gone) {
    if (rows[0].length === 1) throw new Error('A table keeps at least one column.');
    const follow = without(gone, 'column');
    const rest = list => rows[0].map((_, at) => list[at] ?? null).filter((_, at) => at !== gone);
    return {
      rows: rows.map(row => row.filter((_, at) => at !== gone).map(follow)),
      totals: rest(totals).map(kind => kind || ''),
      filters: rest(filters)
    };
  }
  // What a table keeps beside its rows. Nothing is kept when there is nothing to keep.
  function tableMore(width, { totals, filters }) {
    const each = (list, clean) => Array.from({ length: width }, (_, at) => clean(Array.isArray(list) ? list[at] : undefined));
    const sums = each(totals, kind => (TOTALS.some(([known]) => known === kind) ? kind : ''));
    const kept = each(filters, values =>
      Array.isArray(values)
        ? values
            .filter(value => typeof value === 'string')
            .map(value => value.slice(0, 1000))
            .slice(0, 500)
        : null
    );
    return {
      ...(sums.some(Boolean) ? { totals: sums } : {}),
      ...(kept.some(Boolean) ? { filters: kept } : {})
    };
  }

  /* ---------- table of contents ---------- */
  const contentsOf = blocks => blocks.filter(block => block.type === 'heading').map(block => ({ id: block.id, text: block.content }));

  /* ---------- one piece on several pages ---------- */
  const BODY = ['type', 'content', 'items', 'rows', 'totals', 'filters', 'data', 'picture'];
  const bodyOf = block => Object.fromEntries(BODY.filter(key => block[key] !== undefined).map(key => [key, block[key]]));
  const blocksIn = workspace => workspace.pages.flatMap(page => page.blocks);
  // After a change to one copy, the others get the same content. "after" is a fresh copy and may be changed.
  function keepSame(before, after) {
    const shared = blocksIn(after).filter(block => block.shareId);
    if (!shared.length) return after;
    const old = new Map(blocksIn(before).map(block => [block.id, block]));
    for (const changed of shared) {
      const was = old.get(changed.id);
      if (!was?.shareId || JSON.stringify(bodyOf(was)) === JSON.stringify(bodyOf(changed))) continue;
      for (const block of shared) {
        if (block === changed || block.shareId !== changed.shareId) continue;
        for (const key of BODY) delete block[key];
        Object.assign(block, structuredClone(bodyOf(changed)));
      }
    }
    return after;
  }
  const sharedOn = (workspace, pageId, { shareId }) =>
    shareId ? workspace.pages.filter(page => page.id !== pageId && page.blocks.some(block => block.shareId === shareId)) : [];

  /* ---------- finding words ---------- */
  function placesOf(text, words) {
    if (!words.trim()) return [];
    const pattern = new RegExp(
      words.replace(/[.*+?^${}()|[\]\\/-]/g, sign => (sign === '-' ? '\\x2d' : `\\${sign}`)),
      'giu'
    );
    return [...text.matchAll(pattern)].map(found => [found.index, found.index + found[0].length]);
  }

  /* ---------- emojis ---------- */
  function findEmojis(list, words) {
    const asked = words.trim().toLowerCase().split(/\s+/);
    const rank = ({ name, words: more }) => {
      const all = `${name} ${more}`.split(' ');
      if (!asked.every(word => all.some(other => other.startsWith(word)))) return 0;
      if (name === asked.join(' ')) return 4;
      return name.startsWith(asked[0]) ? 3 : name.includes(asked[0]) ? 2 : 1;
    };
    return list
      .map(item => ({ item, at: rank(item) }))
      .filter(({ at }) => at)
      .sort((one, two) => two.at - one.at)
      .map(({ item }) => item);
  }
  // The words after a colon that begins a word, so a time such as 10:30 asks for nothing.
  const askedEmoji = text => /(?:^|\s):([a-z][a-z ]{1,24})$/i.exec(text)?.[1] ?? null;

  /* ---------- icons, covers and favourites ---------- */
  const art = (ground, shapes) =>
    `url("data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 150' preserveAspectRatio='none'><path fill='${ground}' d='M0 0h1200v150H0z'/>${shapes}</svg>`
    )}")`;
  const plain = colour => `linear-gradient(${colour}, ${colour})`;
  const COVERS = [
    ['hills', 'Hills', ''],
    [
      'sea',
      'Sea',
      art(
        '#bfe3ee',
        "<ellipse cx='260' cy='58' rx='34' ry='34' fill='#fff3c9'/><path fill='#5fb0c9' d='M0 92c150-18 300 18 450 0s300-18 450 0 200 12 300 0v58H0z'/><path fill='#2c7f9e' d='M0 118c150-16 300 16 450 0s300-16 450 0 200 10 300 0v32H0z'/>"
      )
    ],
    [
      'night',
      'Night',
      art(
        '#26305c',
        "<ellipse cx='930' cy='48' rx='28' ry='28' fill='#f4ecc6'/><path fill='#dfe5ff' d='M120 30h4v4h-4zM300 60h4v4h-4zM470 24h4v4h-4zM640 70h4v4h-4zM760 30h4v4h-4zM1080 80h4v4h-4z'/><path fill='#3c4a84' d='M0 110l180-60 160 50 220-70 200 70 180-44 260 60v34H0z'/><path fill='#1a2245' d='M0 130l260-34 240 30 300-36 400 40v20H0z'/>"
      )
    ],
    [
      'forest',
      'Forest',
      art(
        '#d7ead0',
        "<path fill='#86b886' d='M0 96l60-50 60 50 70-60 70 60 60-44 60 44 80-64 80 64 60-48 60 48 70-60 70 60 60-44 60 44 80-64 80 64 60-40 60 40v54H0z'/><path fill='#3f7d55' d='M0 124l80-46 80 46 90-54 90 54 80-40 80 40 100-56 100 56 80-44 80 44 90-54 90 54 80-40 80 40v26H0z'/>"
      )
    ],
    [
      'dunes',
      'Dunes',
      art(
        '#fbe3c2',
        "<ellipse cx='620' cy='54' rx='30' ry='30' fill='#f29b68'/><path fill='#eab676' d='M0 100c240-60 420 30 640-8s380-40 560 8v50H0z'/><path fill='#c98649' d='M0 132c300-50 520 14 760-12s320-10 440 6v24H0z'/>"
      )
    ],
    [
      'blocks',
      'Blocks',
      art(
        '#e9e6f7',
        "<path fill='#8d86d8' d='M0 0h150v75H0z'/><path fill='#f2b28c' d='M300 75h150v75H300z'/><path fill='#6cb7ad' d='M600 0h150v75H600z'/><path fill='#f0cf72' d='M900 75h150v75H900z'/><path fill='#c8c3ee' d='M150 75h150v75H150zM450 0h150v75H450zM750 75h150v75H750zM1050 0h150v75h-150z'/>"
      )
    ],
    ['plum', 'Plum', plain('#6f4b8b')],
    ['teal', 'Teal', plain('#2c7a7b')],
    ['rust', 'Rust', plain('#a4532f')],
    ['slate', 'Slate', plain('#55616f')],
    ['none', 'No cover', '']
  ];
  const isEmoji = text =>
    typeof text === 'string' && text.length <= 40 && !/\s|\p{L}/u.test(text) && /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(text);
  function cleanLooks({ icon, cover, favourite }) {
    if (icon && !isEmoji(icon)) throw new Error('Choose an emoji as the icon of the page.');
    const looks = {
      ...(icon ? { icon } : {}),
      ...(favourite === true ? { favourite: true } : {})
    };
    if (!cover) return looks;
    if (cover.kind === 'photo' && cover.picture?.id && cover.picture.name) {
      const { id, name, data } = cover.picture;
      return {
        ...looks,
        cover: {
          kind: 'photo',
          picture: {
            id: String(id),
            name: String(name).slice(0, 255),
            width: 100,
            ...(data ? { data } : {})
          }
        }
      };
    }
    if (cover.kind !== 'drawn' || !COVERS.some(([id]) => id === cover.id)) throw new Error('Choose one of the covers.');
    return cover.id === 'hills' ? looks : { ...looks, cover: { kind: 'drawn', id: cover.id } };
  }

  return Object.freeze({
    TOTALS,
    COVERS,
    isFormula,
    table,
    totalWords,
    asRows,
    valuesIn,
    sortRows,
    deleteRow,
    deleteColumn,
    tableMore,
    contentsOf,
    keepSame,
    sharedOn,
    placesOf,
    findEmojis,
    askedEmoji,
    cleanLooks
  });
});
