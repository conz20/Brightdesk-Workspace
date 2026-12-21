// What to photograph for the New page of Brightdesk Workspace.
'use strict';

module.exports = {
  items: require('../src/workspace-templates').items,
  themes: ['light', 'dark'],
  theme: () => "localStorage.setItem('brightdesk-window-theme', 'system'); 1",
  width: 1440,
  height: 1100,
  size: 900,
  shots: number => (number > 1 ? null : { x: 240, y: 80, width: 1180, height: 885 })
};
