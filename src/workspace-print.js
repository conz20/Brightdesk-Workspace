// What Brightdesk Workspace can print: the open page, or every page of the workspace.
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BrightdeskWorkspacePrint = api;
})(typeof window === 'undefined' ? globalThis : window, () => {
  'use strict';

  // `draw()` draws the page that is open. `loadPictures(ids)` gets pictures ready, so none is missing on paper.
  function create({ isOpen, page, workspace, openPage, draw, loadPictures }) {
    let scope = null;

    const scopes = () =>
      isOpen()
        ? [
            { id: 'page', caption: 'Print this page', drawing: 'onePage' },
            {
              id: 'workspace',
              caption: 'Print the whole workspace',
              note: 'Each page on a new sheet'
            }
          ]
        : [];

    async function choose(id) {
      scope = id;
      if (!isOpen() || !id) return;
      const pages = id === 'workspace' ? workspace().pages : [page()];
      await loadPictures(pages.flatMap(item => (item.blocks || []).filter(block => block.type === 'picture').map(block => block.picture.id)));
    }

    function printed() {
      if (scope !== 'workspace' || !isOpen()) return draw();
      // Pages for projects, clients and the like are drawn by the window, so every page is opened for a moment.
      const here = page().id;
      try {
        return workspace().pages.flatMap(({ id }, index) => {
          openPage(id);
          const parts = draw();
          if (index) parts[0].style.breakBefore = 'page';
          return parts;
        });
      } finally {
        openPage(here);
      }
    }

    return Object.freeze({ scopes, choose, printed });
  }

  return Object.freeze({ create });
});
