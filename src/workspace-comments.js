// Comments on a line, in a pane beside the page, and the headings that fold.
window.BrightdeskWorkspaceComments = (() => {
  'use strict';

  const parts = window.BrightdeskWorkspaceParts;
  const { make, icon } = window.BrightdeskFrame;
  const { me, setMe, press } = window.BrightdeskWorkspaceComponents;
  let pane = null;
  let list = null;
  let ui = null;
  // The line that a new comment is about.
  let chosen = null;
  let showDone = false;

  const cardOf = id => document.querySelector(`#workspace-block-list [data-block-id="${CSS.escape(id)}"]`);
  const about = block =>
    (block.type === 'picture'
      ? block.content || 'Picture'
      : block.content ||
        parts.words(block).split('\n').filter(Boolean).join(', ') ||
        block.items?.map(item => item.text).join(', ') ||
        block.rows?.flat().filter(Boolean).join(', ') ||
        'This line'
    ).slice(0, 90);
  const when = at =>
    at
      ? new Date(at).toLocaleString(undefined, {
          dateStyle: 'medium',
          timeStyle: 'short'
        })
      : '';

  function composer(caption, placeholder, send) {
    const box = make('textarea', { rows: 2, maxLength: 4000, placeholder });
    box.setAttribute('aria-label', caption);
    const button = make('button', {
      type: 'button',
      className: 'secondary',
      text: 'Send'
    });
    const go = () => box.value.trim() && send(box.value);
    button.addEventListener('click', go);
    box.addEventListener('keydown', event => {
      if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      go();
    });
    return make('div', { className: 'workspace-comment-box' }, [box, button]);
  }
  function said({ id, by, text, at }, remove) {
    return make('div', { className: 'workspace-said' }, [
      make('b', { text: by }),
      make('small', { text: when(at) }),
      press('Delete comment', 'close', () => window.confirm('Delete this comment?') && remove(id)),
      make('p', { text })
    ]);
  }
  function thread(block, comment) {
    const remove = id => ui().change((api, workspace, pageId) => api.deleteComment(workspace, pageId, block.id, id));
    const settle = press(comment.done ? 'Open again' : 'Settled', comment.done ? 'undo' : 'check', () =>
      ui().change((api, workspace, pageId) => api.settleComment(workspace, pageId, block.id, comment.id, !comment.done))
    );
    return make('article', { className: `workspace-thread${comment.done ? ' is-done' : ''}` }, [
      settle,
      said(comment, remove),
      ...comment.replies.map(reply => said(reply, remove)),
      ...(comment.done
        ? []
        : [
            composer(`Answer ${comment.by}`, 'Answer', text =>
              ui().change((api, workspace, pageId) =>
                api.addComment(workspace, pageId, block.id, {
                  text,
                  by: me(),
                  to: comment.id
                })
              )
            )
          ])
    ]);
  }
  function drawPane(page) {
    if (!pane.isOpen('comments')) return;
    if (!page) {
      pane.hide();
      return;
    }
    if (!page.blocks.some(block => block.id === chosen)) chosen = null;
    const name = make('input', { type: 'text', value: me(), maxLength: 120 });
    name.addEventListener('change', () => {
      setMe(name.value);
      ui().render();
    });
    const groups = page.blocks.flatMap(block => {
      const shown = (block.comments || []).filter(comment => showDone || !comment.done);
      if (!shown.length && block.id !== chosen) return [];
      const go = make('button', {
        type: 'button',
        className: 'workspace-comment-about',
        text: about(block),
        title: 'Go to this line'
      });
      go.addEventListener('click', () => goTo(block.id));
      const write =
        block.id === chosen
          ? [
              composer(
                'New comment',
                'Write a comment',
                text =>
                  ui().change((api, workspace, pageId) =>
                    api.addComment(workspace, pageId, block.id, {
                      text,
                      by: me()
                    })
                  ) && pane.show('comments', 'Comments')
              )
            ]
          : [];
      return [make('section', {}, [go, ...shown.map(comment => thread(block, comment)), ...write])];
    });
    const done = page.blocks.reduce((sum, block) => sum + (block.comments?.length || 0) - parts.openComments(block), 0);
    const toggle = make('input', { type: 'checkbox', checked: showDone });
    toggle.addEventListener('change', () => {
      showDone = toggle.checked;
      drawPane(page);
    });
    list.replaceChildren(
      make('label', {}, ['Your name', name]),
      ...(done ? [make('label', { className: 'workspace-show-done' }, [toggle, `Show settled comments (${done})`])] : []),
      ...(groups.length
        ? groups
        : [
            make('p', {
              text: 'No comments on this page. Choose the speech bubble beside a line to write one.'
            })
          ])
    );
  }
  function goTo(id) {
    const page = ui().page();
    if (parts.foldedLines(page.blocks).has(id))
      ui().change((api, workspace, pageId) => api.foldBlock(workspace, pageId, parts.foldedLines(page.blocks).get(id), false));
    const card = cardOf(id);
    card?.scrollIntoView({ block: 'center' });
    card?.classList.add('is-shown');
    setTimeout(() => card?.classList.remove('is-shown'), 1600);
  }
  function write(id) {
    chosen = id;
    pane.show('comments', 'Comments');
    drawPane(ui().page());
    const box = list.querySelector('[aria-label="New comment"]');
    box?.scrollIntoView({ block: 'nearest' });
    box?.focus();
  }

  function arrange(page) {
    drawPane(page);
    if (!page) return;
    const hidden = parts.foldedLines(page.blocks);
    const cards = new Map(Array.from(document.getElementById('workspace-block-list').children, card => [card.dataset.blockId, card]));
    for (const block of page.blocks) {
      const card = cards.get(block.id);
      if (!card) continue;
      card.hidden = hidden.has(block.id);
      const open = parts.openComments(block);
      card.querySelector('.workspace-block-tools').prepend(press('Comment on this line', 'comment', () => write(block.id)));
      if (open) {
        const mark = make(
          'button',
          {
            type: 'button',
            className: 'workspace-comment-mark',
            title: `${open} ${open === 1 ? 'comment' : 'comments'}`
          },
          [icon('comment', 14), String(open)]
        );
        mark.setAttribute('aria-label', mark.title);
        mark.addEventListener('click', () => write(block.id));
        card.append(mark);
      }
      if (block.type !== 'heading') continue;
      const lines = [...hidden.values()].filter(under => under === block.id).length;
      const caption = `${block.folded ? 'Open' : 'Fold'} ${block.content}`;
      const fold = press(caption, block.folded ? 'forward' : 'down', () => {
        ui().change((api, workspace, pageId) => api.foldBlock(workspace, pageId, block.id, !block.folded));
        cardOf(block.id)?.querySelector('.workspace-fold')?.focus();
      });
      fold.classList.add('workspace-fold');
      fold.setAttribute('aria-expanded', String(!block.folded));
      card.prepend(fold);
      if (lines)
        card.append(
          make('small', {
            className: 'workspace-folded',
            text: `${lines} ${lines === 1 ? 'line' : 'lines'} folded`
          })
        );
    }
  }
  function setUp(host, getUi) {
    ui = getUi;
    pane = window.BrightdeskFrame.addPane(host);
    list = make('div', { className: 'workspace-comments' });
    pane.add('comments', list);
  }
  function toggle() {
    if (pane.isOpen('comments')) return pane.hide();
    chosen = null;
    pane.show('comments', 'Comments');
    return drawPane(ui().page());
  }
  const count = page => page.blocks.reduce((sum, block) => sum + parts.openComments(block), 0);

  return Object.freeze({
    setUp,
    arrange,
    toggle,
    write,
    goTo,
    count,
    isOpen: () => pane?.isOpen('comments') === true
  });
})();
