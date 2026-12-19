// Voting tables, progress trackers, boards, code, folded sections and comments. Only the rules: nothing is drawn here.
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BrightdeskWorkspaceParts = api;
})(typeof window === 'undefined' ? globalThis : window, () => {
  'use strict';

  const TYPES = ['voting', 'tracker', 'board', 'code'];
  const STATES = [
    ['not-started', 'Not started'],
    ['in-progress', 'In progress'],
    ['blocked', 'Blocked'],
    ['done', 'Done']
  ];
  const newId = () => globalThis.crypto.randomUUID();
  const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const isDay = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

  /* ---------- what is kept ---------- */
  function listOf(value, most, what) {
    if (!Array.isArray(value) || value.length > most || !value.every(isObject)) throw new Error(`A page contains ${what} that cannot be read.`);
    const used = new Set();
    return value.map(item => {
      const id = typeof item.id === 'string' && item.id && item.id.length <= 200 && !used.has(item.id) ? item.id : newId();
      used.add(id);
      return { ...item, id };
    });
  }
  const line = (value, most = 1000) => (typeof value === 'string' ? value.slice(0, most) : '');
  const namesIn = value => [
    ...new Set((Array.isArray(value) ? value : []).filter(name => typeof name === 'string' && name.trim()).map(name => name.trim().slice(0, 120)))
  ];

  const CLEAN = {
    voting: ({ rows }) => ({
      rows: listOf(rows, 200, 'a voting table').map(({ id, idea, pros, cons, votes }) => ({
        id,
        idea: line(idea),
        pros: line(pros),
        cons: line(cons),
        votes: namesIn(votes)
      }))
    }),
    tracker: ({ rows }) => ({
      rows: listOf(rows, 500, 'a progress tracker').map(({ id, text, who, date, state }) => ({
        id,
        text: line(text),
        who: line(who, 120),
        date: isDay(date) ? date : '',
        state: STATES.some(([known]) => known === state) ? state : 'not-started'
      }))
    }),
    board({ columns, cards }) {
      const kept = listOf(columns, 20, 'a board').map(({ id, name }) => ({
        id,
        name: line(name, 120)
      }));
      if (!kept.length) throw new Error('A board needs at least one column.');
      return {
        columns: kept,
        cards: listOf(cards, 1000, 'a board').map(({ id, columnId, text, who }) => ({
          id,
          columnId: kept.some(column => column.id === columnId) ? columnId : kept[0].id,
          text: line(text),
          who: line(who, 120)
        }))
      };
    },
    code: ({ language }) => ({
      language: LANGUAGES.some(([id]) => id === language) ? language : 'plain'
    })
  };
  const START = {
    voting: () => ({
      rows: ['First idea', 'Second idea', ''].map(idea => ({
        idea,
        votes: []
      }))
    }),
    tracker: () => ({
      rows: ['First task', 'Second task', ''].map(text => ({ text }))
    }),
    board: () => {
      const columns = ['To do', 'Doing', 'Done'].map(name => ({
        id: newId(),
        name
      }));
      return {
        columns,
        cards: [{ columnId: columns[0].id, text: 'First card' }]
      };
    },
    code: () => ({ language: 'javascript' })
  };
  function clean(type, data) {
    if (data === undefined) return CLEAN[type](START[type]());
    if (!isObject(data)) throw new Error('A page contains a part that cannot be read.');
    return CLEAN[type](data);
  }
  const stateName = id => STATES.find(([known]) => known === id)[1];
  const isDone = rows => rows.filter(row => row.state === 'done').length;
  // The ideas with the most votes, when there are any.
  function leading(rows) {
    const most = Math.max(0, ...rows.map(row => row.votes.length));
    return most ? rows.filter(row => row.votes.length === most).map(row => row.id) : [];
  }
  function vote(rows, id, name) {
    return rows.map(row =>
      row.id !== id
        ? row
        : {
            ...row,
            votes: row.votes.includes(name) ? row.votes.filter(other => other !== name) : [...row.votes, name]
          }
    );
  }
  // Puts a card in another column, before another card or at the end.
  function moveCard({ columns, cards }, id, columnId, beforeId) {
    const card = cards.find(item => item.id === id);
    if (!card || beforeId === id) return { columns, cards };
    const rest = cards.filter(item => item.id !== id);
    const at = beforeId ? rest.findIndex(item => item.id === beforeId) : -1;
    rest.splice(at < 0 ? rest.length : at, 0, { ...card, columnId });
    return { columns, cards: rest };
  }

  // The part as rows of a table, for paper, email and looking things up.
  function table({ type, data }) {
    if (type === 'voting')
      return [
        ['Idea', 'Pros', 'Cons', 'Votes'],
        ...data.rows.map(row => [row.idea, row.pros, row.cons, row.votes.length ? `${row.votes.length} (${row.votes.join(', ')})` : '0'])
      ];
    if (type === 'tracker') return [['Task', 'Who', 'When', 'Progress'], ...data.rows.map(row => [row.text, row.who, row.date, stateName(row.state)])];
    const columns = data.columns.map(column =>
      data.cards.filter(card => card.columnId === column.id).map(card => (card.who ? `${card.text} (${card.who})` : card.text))
    );
    const high = Math.max(0, ...columns.map(cards => cards.length));
    return [data.columns.map(column => column.name), ...Array.from({ length: high }, (_, row) => columns.map(cards => cards[row] || ''))];
  }
  const isTable = type => ['voting', 'tracker', 'board'].includes(type);
  const words = block => (isTable(block.type) ? table(block).flat().join('\n') : '');

  /* ---------- folded sections ---------- */
  // The lines under a folded heading, up to the next heading.
  function foldedLines(blocks) {
    const hidden = new Map();
    let under = null;
    for (const block of blocks) {
      if (block.type === 'heading') under = block.folded ? block.id : null;
      else if (under) hidden.set(block.id, under);
    }
    return hidden;
  }
  function foldAll(blocks, isFolded) {
    blocks.filter(block => block.type === 'heading').forEach(block => setFolded(block, isFolded));
  }
  function setFolded(block, isFolded) {
    if (isFolded) block.folded = true;
    else delete block.folded;
  }
  // Opens the section that holds a line.
  function unfoldAround(blocks, id) {
    const heading = blocks
      .slice(
        0,
        blocks.findIndex(block => block.id === id)
      )
      .findLast(block => block.type === 'heading');
    if (heading) setFolded(heading, false);
  }

  /* ---------- comments ---------- */
  function say(text, by, at) {
    const said = String(text ?? '').trim();
    if (!said) throw new Error('Write a comment first.');
    if (said.length > 4000) throw new Error('A comment can have 4000 letters.');
    return {
      id: newId(),
      by:
        String(by ?? '')
          .trim()
          .slice(0, 120) || 'Me',
      text: said,
      at
    };
  }
  const cleanSaid = ({ id, by, text, at }) => ({
    id,
    by: line(by, 120) || 'Me',
    text: line(text, 4000),
    at: line(at, 40)
  });
  const cleanComments = value =>
    listOf(value, 500, 'comments').map(comment => ({
      ...cleanSaid(comment),
      done: comment.done === true,
      replies: listOf(comment.replies || [], 500, 'comments').map(cleanSaid)
    }));
  const openComments = block => (block.comments || []).filter(comment => !comment.done).length;

  /* ---------- colours for code ---------- */
  const LANGUAGES = [
    ['plain', 'Plain text'],
    ['c', 'C and C++'],
    ['csharp', 'C#'],
    ['css', 'CSS'],
    ['go', 'Go'],
    ['html', 'HTML and XML'],
    ['java', 'Java'],
    ['javascript', 'JavaScript'],
    ['json', 'JSON'],
    ['kotlin', 'Kotlin'],
    ['php', 'PHP'],
    ['python', 'Python'],
    ['ruby', 'Ruby'],
    ['rust', 'Rust'],
    ['shell', 'Shell'],
    ['sql', 'SQL'],
    ['swift', 'Swift'],
    ['typescript', 'TypeScript'],
    ['yaml', 'YAML']
  ];
  const JS =
    'async await break case catch class const continue default delete do else export extends false finally for from function if import in instanceof let new null of return static super switch this throw true try typeof undefined var void while yield';
  const KEYWORDS = {
    javascript: JS,
    typescript: `${JS} abstract any as boolean declare enum implements interface keyof namespace never number private protected public readonly string type unknown`,
    json: 'true false null',
    yaml: 'true false null yes no',
    python:
      'and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield match case self',
    ruby: 'begin break case class def do else elsif end ensure false for if in module next nil not or redo rescue retry return self super then true unless until when while yield require',
    shell: 'case do done elif else esac export fi for function if in local return then until while echo exit set source',
    sql: 'add all alter and as asc between by case create delete desc distinct drop else end exists foreign from full group having in index inner insert into is join key left like limit not null on or order outer primary references right select set table then union unique update values view when where with',
    java: 'abstract boolean break byte case catch char class const continue default do double else enum extends false final finally float for if implements import instanceof int interface long new null package private protected public record return short static super switch this throw throws true try var void while',
    csharp:
      'abstract as async await base bool break byte case catch char class const continue decimal default delegate do double else enum event false finally float for foreach get if in int interface internal is lock long namespace new null object out override private protected public readonly record ref return sealed set static string struct switch this throw true try typeof using var virtual void while yield',
    c: 'auto bool break case catch char class const constexpr continue default delete do double else enum extern false float for friend if inline int long namespace new nullptr operator private protected public return short signed sizeof static struct switch template this throw true try typedef typename union unsigned using virtual void volatile while include define',
    go: 'break case chan const continue default defer else fallthrough false for func go goto if import interface map nil package range return select struct switch true type var string int bool error',
    rust: 'as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while',
    php: 'abstract and array as break case catch class const continue default do echo else elseif extends false final finally fn for foreach function if implements include interface namespace new null private protected public require return static switch this throw trait true try use var while',
    kotlin:
      'as break class continue data do else false for fun if in interface is null object override package private protected public return sealed super this throw true try typealias val var when while import',
    swift:
      'as break case catch class continue default defer do else enum extension false for func guard if import in init inout internal is let nil private protocol public return self static struct super switch throw throws true try var where while',
    css: 'important'
  };
  const HASH = new Set(['python', 'ruby', 'shell', 'yaml']);
  const STRING = `"(?:\\\\[\\s\\S]|[^"\\\\\\n])*"?|'(?:\\\\[\\s\\S]|[^'\\\\\\n])*'?`;
  function patternFor(language) {
    const comment =
      language === 'sql'
        ? '--[^\\n]*|/\\*[\\s\\S]*?(?:\\*/|$)'
        : HASH.has(language)
          ? '#[^\\n]*'
          : language === 'css'
            ? '/\\*[\\s\\S]*?(?:\\*/|$)'
            : `//[^\\n]*|/\\*[\\s\\S]*?(?:\\*/|$)${language === 'php' ? '|#[^\\n]*' : ''}`;
    const long =
      language === 'python'
        ? `"""[\\s\\S]*?(?:"""|$)|'''[\\s\\S]*?(?:'''|$)|`
        : ['javascript', 'typescript', 'go', 'shell'].includes(language)
          ? '`(?:\\\\[\\s\\S]|[^`\\\\])*`?|'
          : '';
    return new RegExp(
      `(?<comment>${comment})|(?<string>${long}${STRING})|(?<number>(?<![\\w.])(?:0x[\\da-f]+|\\d[\\d_]*(?:\\.\\d+)?(?:e[+-]?\\d+)?))|(?<word>[A-Za-z_$@][\\w$-]*)`,
      'gi'
    );
  }
  const MARKUP = /(?<comment><!--[\s\S]*?(?:-->|$))|(?<keyword><\/?[A-Za-z][\w:.-]*|\/?>)|(?<string>"[^"]*"?|'[^']*'?)|(?<call>[\w:@-]+(?==))/g;

  // Cuts code into pieces, each with the kind of thing it is. Put together again they are exactly the code.
  function colour(code, language) {
    if (language === 'plain' || code.length > 20000) return code ? [{ text: code, kind: '' }] : [];
    const keywords = new Set((KEYWORDS[language] || '').split(' '));
    const isLoose = language === 'sql';
    const pieces = [];
    let from = 0;
    const add = (text, kind) => {
      if (!text) return;
      if (pieces.at(-1)?.kind === kind) pieces.at(-1).text += text;
      else pieces.push({ text, kind });
    };
    for (const found of code.matchAll(language === 'html' ? MARKUP : patternFor(language))) {
      let [text] = found;
      let [kind] = Object.entries(found.groups).find(([, value]) => value !== undefined);
      if (kind === 'word') {
        // A name such as max-width is one word in CSS and three pieces anywhere else.
        if (language !== 'css' && language !== 'yaml' && text.includes('-')) text = text.slice(0, text.indexOf('-'));
        const next = code.slice(found.index + text.length).match(/^\s*([(:])/)?.[1];
        const isKeyword = keywords.has(isLoose ? text.toLowerCase() : text);
        kind = isKeyword ? 'keyword' : next === '(' || (next === ':' && ['css', 'yaml'].includes(language)) ? 'call' : '';
      }
      // In JSON the name before a colon is not a value.
      if (kind === 'string' && language === 'json' && /^\s*:/.test(code.slice(found.index + text.length))) kind = 'call';
      if (found.index < from) continue;
      add(code.slice(from, found.index), '');
      add(text, kind);
      from = found.index + text.length;
    }
    add(code.slice(from), '');
    return pieces;
  }

  return Object.freeze({
    TYPES,
    STATES,
    LANGUAGES,
    clean,
    stateName,
    isDone,
    leading,
    vote,
    moveCard,
    table,
    isTable,
    words,
    foldedLines,
    foldAll,
    setFolded,
    unfoldAround,
    say,
    cleanComments,
    openComments,
    colour,
    newId
  });
});
