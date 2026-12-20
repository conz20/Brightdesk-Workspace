// How pages belong together: pages inside pages, and mentions such as "@Trips" in the words of a page.
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BrightdeskWorkspaceLinks = api;
})(typeof window === 'undefined' ? globalThis : window, () => {
  'use strict';

  const DATE = /^@\d{1,2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}/;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const isLetter = sign => Boolean(sign) && /[\p{L}\p{N}]/u.test(sign);
  const dateWords = date => `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;

  // The pages that hold this one, the outermost first. A circle in damaged data ends the walk.
  function pathTo(pages, id) {
    const byId = new Map(pages.map(page => [page.id, page]));
    const path = [];
    const seen = new Set([id]);
    let holder = byId.get(byId.get(id)?.parentId);
    while (holder && !seen.has(holder.id)) {
      path.unshift(holder);
      seen.add(holder.id);
      holder = byId.get(holder.parentId);
    }
    return path;
  }
  const isInside = (pages, id, holderId) => pathTo(pages, id).some(page => page.id === holderId);

  function pageTree(pages, closed = new Set()) {
    const ids = new Set(pages.map(page => page.id));
    // A page whose holder is gone, or that holds itself in a circle, is shown at the top.
    const holderOf = page => {
      if (!page.parentId || !ids.has(page.parentId)) return '';
      return isInside(pages, page.parentId, page.id) || page.parentId === page.id ? '' : page.parentId;
    };
    const inside = new Map();
    pages.forEach(page => {
      const holder = holderOf(page);
      inside.set(holder, [...(inside.get(holder) || []), page]);
    });
    const rows = [];
    const add = (holder, depth) =>
      (inside.get(holder) || []).forEach(page => {
        const kids = (inside.get(page.id) || []).length;
        rows.push({ page, depth, kids });
        if (!closed.has(page.id)) add(page.id, depth + 1);
      });
    add('', 0);
    return rows;
  }

  // Cuts the words into plain pieces and mentions. The longest name wins, so "@Trips 2027" is not "@Trips".
  function segments(text, { pages = [], people = [] }) {
    const names = [...pages.map(page => ({ kind: 'page', name: page.title, id: page.id })), ...people.map(name => ({ kind: 'person', name }))].sort(
      (a, b) => b.name.length - a.name.length
    );
    const parts = [];
    let plain = 0;
    for (let at = text.indexOf('@'); at >= 0; at = text.indexOf('@', at + 1)) {
      if (at < plain || isLetter(text[at - 1])) continue;
      const rest = text.slice(at);
      const date = DATE.exec(rest)?.[0];
      const found = names.find(({ name }) => rest.startsWith(name, 1) && !isLetter(rest[name.length + 1]));
      const words = found ? `@${found.name}` : date && !isLetter(rest[date.length]) ? date : '';
      if (!words) continue;
      if (at > plain) parts.push({ text: text.slice(plain, at) });
      parts.push({
        text: words,
        kind: found?.kind || 'date',
        ...(found?.id ? { id: found.id } : {})
      });
      plain = at + words.length;
    }
    if (plain < text.length) parts.push({ text: text.slice(plain) });
    return parts;
  }
  // The words after the last "@" when they still ask for a name: not once a whole name is there and the line goes on.
  function askedFor(text, names) {
    const asked = /(?:^|[^\p{L}\p{N}])@([^\n@]{0,60})$/u.exec(text);
    if (!asked) return null;
    const [first] = segments(`@${asked[1]}`, names);
    return first.kind && first.text.length <= asked[1].length ? null : asked[1];
  }
  const renameIn = (text, names, id, title) =>
    segments(text, names)
      .map(part => (part.id === id ? `@${title}` : part.text))
      .join('');
  const wordsOf = block => [block.content || '', ...(block.items || []).map(item => item.text)];
  const mentioning = (workspace, id) =>
    workspace.pages.filter(
      page => page.id !== id && page.blocks.some(block => wordsOf(block).some(text => segments(text, workspace).some(part => part.id === id)))
    );

  // The same pages, each with the lines that name this one.
  const linksTo = (workspace, id) =>
    mentioning(workspace, id).map(page => ({
      page,
      lines: page.blocks.flatMap(block =>
        wordsOf(block)
          .filter(text => segments(text, workspace).some(part => part.id === id))
          .map(text => ({ blockId: block.id, text }))
      )
    }));

  return Object.freeze({
    dateWords,
    pathTo,
    isInside,
    pageTree,
    segments,
    askedFor,
    renameIn,
    mentioning,
    linksTo
  });
});
