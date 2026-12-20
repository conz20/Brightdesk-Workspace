// The keyboard shortcuts of Brightdesk Workspace. They follow the keys people already know from similar programs.
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    root.BrightdeskWorkspaceShortcuts = api;
    root.BrightdeskShortcuts.begin({
      name: 'Brightdesk Workspace',
      groups: api.groups,
      window: { work: '#workspace-wrap', say: words => root.BrightdeskFrame.showMessage(words) }
    });
  }
})(typeof window === 'undefined' ? globalThis : window, () => {
  'use strict';

  const ui = () => window.BrightdeskWorkspaceUI;
  const cardNow = () => document.activeElement?.closest('[data-block-id]');
  const cardOf = id => document.querySelector(`#workspace-block-list [data-block-id="${CSS.escape(id)}"]`);
  const startOf = type => BrightdeskPageBlocks.BLOCKS.find(block => block.type === type).start;
  const focusIn = card => card?.querySelector('input[type="text"], textarea, input')?.focus();
  // Does something to the line the person is in, after keeping the words they have just typed.
  function onLine(action) {
    const card = cardNow();
    if (!card) return BrightdeskFrame.showMessage('Click in a line first');
    const { blockId } = card.dataset;
    const block = ui()
      .page()
      .blocks.find(item => item.id === blockId);
    const field = card.querySelector('.workspace-block-content');
    const content = field ? field.value : block.content;
    ui().change((api, workspace, pageId) =>
      action({ api, workspace: field ? api.updateBlock(workspace, pageId, blockId, { content }) : workspace, pageId, id: blockId, block, content })
    );
    focusIn(cardOf(blockId));
  }
  const simple = type => !['table', 'checklist', 'divider', 'picture', 'voting', 'tracker', 'board', 'contents'].includes(type);
  const turn = type =>
    onLine(({ api, workspace, pageId, id, block, content }) => {
      const keeps = simple(type) && simple(block.type) && typeof content === 'string' && content;
      return api.convertBlock(workspace, pageId, id, { type, content: keeps ? content : startOf(type) });
    });
  const move = way => onLine(({ api, workspace, pageId, id }) => api.moveBlock(workspace, pageId, id, way));
  const copy = () =>
    onLine(({ api, workspace, pageId, id, block, content }) =>
      api.addBlock(workspace, pageId, { ...structuredClone(block), id: undefined, content }, { afterId: id })
    );
  const remove = () => onLine(({ api, workspace, pageId, id }) => api.deleteBlock(workspace, pageId, id));

  function comment() {
    const card = cardNow();
    if (!card) return BrightdeskFrame.showMessage('Click in a line first');
    const { blockId } = card.dataset;
    // Leaving the line keeps the words that were just written.
    document.activeElement.blur();
    return BrightdeskWorkspaceComments.write(blockId);
  }
  // The heading of the line the person is in.
  function fold() {
    const card = cardNow();
    if (!card) return BrightdeskFrame.showMessage('Click in a line first');
    const { blocks } = ui().page();
    const heading = blocks.slice(0, blocks.findIndex(block => block.id === card.dataset.blockId) + 1).findLast(block => block.type === 'heading');
    if (!heading) return BrightdeskFrame.showMessage('There is no heading above this line');
    document.activeElement.blur();
    ui().change((api, workspace, pageId) => api.foldBlock(workspace, pageId, heading.id, !heading.folded));
    return focusIn(cardOf(heading.id));
  }

  function step(by) {
    const lines = [...document.querySelectorAll('#workspace-block-list [data-block-id]')];
    focusIn(lines[lines.indexOf(cardNow()) + by]);
  }

  const groups = [
    {
      name: 'This line',
      entries: [
        { keys: 'Mod+Alt+1', does: 'Heading', run: () => turn('heading') },
        { keys: 'Mod+1', does: 'Checklist', run: () => turn('checklist') },
        { keys: 'Mod+.', does: 'Bulleted list', run: () => turn('bullet') },
        { keys: 'Mod+/', does: 'Numbered list', run: () => turn('numbered') },
        { keys: 'Mod+Alt+0', does: 'Text', run: () => turn('paragraph') },
        { keys: 'Mod+Alt+Q', does: 'Quote', run: () => turn('quote') },
        { keys: 'Mod+Alt+T', does: 'Table', run: () => turn('table') },
        { keys: 'Mod+Alt+C', does: 'Callout', run: () => turn('callout') },
        { keys: 'Mod+Alt+D', does: 'Divider', run: () => turn('divider') },
        { keys: 'Mod+Alt+V', does: 'Voting table', run: () => turn('voting') },
        { keys: 'Mod+Alt+P', does: 'Progress tracker', run: () => turn('tracker') },
        { keys: 'Mod+Alt+B', does: 'Board', run: () => turn('board') },
        { keys: 'Mod+Alt+K', does: 'Code', run: () => turn('code') },
        { keys: 'Mod+Alt+O', does: 'Table of contents', run: () => turn('contents') },
        { keys: 'Mod+Alt+E', does: 'Emoji', run: () => BrightdeskWorkspaceLooks.openEmojis() },
        { keys: 'Mod+Alt+M', does: 'Comment on this line', run: comment },
        { keys: 'Mod+Alt+F', does: 'Fold or open this section', run: fold },
        { keys: 'Mod+ArrowDown', does: 'Go to the line below', run: () => step(1), when: () => Boolean(cardNow()) },
        { keys: 'Mod+ArrowUp', does: 'Go to the line above', run: () => step(-1), when: () => Boolean(cardNow()) },
        { keys: 'Alt+Shift+ArrowUp', does: 'Move this line up', run: () => move('up') },
        { keys: 'Alt+Shift+ArrowDown', does: 'Move this line down', run: () => move('down') },
        { keys: 'Mod+D', does: 'Copy this line', run: copy },
        { keys: 'Mod+Shift+Backspace', does: 'Delete this line', run: remove },
        { keys: 'Enter', does: 'New line below', builtIn: true }
      ]
    },
    {
      name: 'Signs to start a line',
      entries: [
        { keys: '/', does: 'Choose what to add', builtIn: true },
        { keys: '@', does: 'Mention a page, a person or a date, anywhere in a line', builtIn: true },
        { keys: ':', does: 'An emoji by its name, anywhere in a line', builtIn: true },
        { keys: '#', does: 'Heading, then a space', builtIn: true },
        { keys: '-', does: 'Bulleted list, then a space', builtIn: true },
        { keys: '1.', does: 'Numbered list, then a space', builtIn: true },
        { keys: '[]', does: 'Checklist, then a space', builtIn: true },
        { keys: '>', does: 'Quote, then a space', builtIn: true },
        { keys: '---', does: 'Divider, then a space', builtIn: true },
        { keys: '```', does: 'Code, then a space', builtIn: true }
      ]
    },
    {
      name: 'Pages',
      entries: [
        { keys: 'Mod+N', does: 'New page', press: 'New page' },
        { keys: 'Mod+Alt+N', does: 'New page inside this page', run: () => ui().newPage(ui().page()?.id) },
        { keys: 'Mod+Shift+N', does: 'New workspace', press: 'New workspace' },
        { keys: 'Mod+F', does: 'Find in this page', run: () => BrightdeskWorkspaceLooks.openFind() },
        { keys: 'Mod+Alt+S', does: 'Add this page to the favourites, or take it out', run: () => BrightdeskWorkspaceLooks.toggleFavourite() },
        { keys: 'F2', does: 'Rename this page', press: 'Rename' },
        { keys: 'Mod+Shift+E', does: 'Email as text', run: () => void BrightdeskFrame.email(false) }
      ]
    }
  ];
  return Object.freeze({ groups });
});
