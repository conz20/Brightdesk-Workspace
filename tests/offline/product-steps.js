"use strict";

// Brightdesk Workspace's own steps for the shared offline acceptance recorder (./network-recorder.js).
// Each step is page code run inside the Workspace window, in its own block so that the helpers it
// declares do not clash with the next step's.

// Workspace opens on its home view. This opens the first workspace's first page, as a person would
// by clicking the workspace on the home view, and waits until the page's Add block form shows.
const openFirstPage = `
    const addBlock = () => document.getElementById('workspace-add-block');
    const homeBy = Date.now() + 20000;
    while (addBlock()?.hidden !== false && !document.querySelector('.workspace-home-workspace-item') && Date.now() < homeBy) await wait(200);
    if (addBlock()?.hidden !== false) {
      const firstWorkspace = document.querySelector('.workspace-home-workspace-item');
      if (!firstWorkspace) throw new Error('The home view shows no workspace to open.');
      firstWorkspace.click();
      const pageBy = Date.now() + 10000;
      while (addBlock()?.hidden !== false && Date.now() < pageBy) await wait(200);
    }
    if (addBlock()?.hidden !== false) throw new Error('The workspace page did not open for adding blocks.');`;

module.exports = {
  // Where Workspace keeps workspaces, pages and blocks on this device.
  storageKey: "brightdesk-workspaces-v1",
  // The page search box is there once Workspace has drawn its sidebar.
  editorId: "workspace-page-search",
  // A new profile starts with My workspace and its first page. Opens that page to work on.
  startNewWork: `{${openFirstPage}
  }`,
  // Adds a text block holding the words to the open page, through the Add block form, as a person would.
  typeWords: (words) => `{${openFirstPage}
    document.getElementById('workspace-block-type').value = 'paragraph';
    const content = document.getElementById('workspace-block-content');
    content.value = ${JSON.stringify(words)};
    content.dispatchEvent(new Event('input', { bubbles: true }));
    addBlock().requestSubmit();
    await wait(400);
    const status = (document.getElementById('workspace-status')?.textContent || '').trim();
    const added = [...document.querySelectorAll('#workspace-block-list .workspace-block-content')].some(box => (box.value || '').includes(${JSON.stringify(words)}));
    if (!added) throw new Error('The block was not added' + (status ? ': ' + status : '.'));
  }`,
  // Searches the pages and returns how many pages the sidebar's page list shows for the words. Page
  // search looks inside every block, and the sidebar filters to the matching pages in any view,
  // including the home view Workspace reopens on.
  search: (word) => `
    const search = document.getElementById('workspace-page-search');
    const pagesFor = async (text) => {
      search.value = text;
      search.dispatchEvent(new Event('input', { bubbles: true }));
      await wait(800);
      return document.querySelectorAll('#workspace-page-list .workspace-page-item').length;
    };
    // A word on no page must empty the list, so a count below really comes from the search.
    if (await pagesFor('zzqx-no-such-words-zzqx') !== 0) throw new Error('Page search did not filter the page list.');
    return await pagesFor(${JSON.stringify(word)});`,
};
