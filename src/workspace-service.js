// Keeps this script's names out of the scope that all page scripts share.
(() => {
  'use strict';
  const links = typeof module !== 'undefined' && module.exports ? require('./workspace-links.js') : window.BrightdeskWorkspaceLinks;
  const parts = typeof module !== 'undefined' && module.exports ? require('./workspace-components.js') : window.BrightdeskWorkspaceParts;
  const extras = typeof module !== 'undefined' && module.exports ? require('./workspace-extras.js') : window.BrightdeskWorkspaceExtras;
  const BLOCK_TYPES = new Set([
    'contents',
    'paragraph',
    'heading',
    'bullet',
    'numbered',
    'callout',
    'quote',
    'divider',
    'checklist',
    'table',
    'picture',
    ...parts.TYPES
  ]);
  const PICTURE_WIDTHS = new Set([25, 50, 75, 100]);
  const pictureOf = (value, width = 100) => {
    if (!value?.id || !value.name) throw new Error('Choose a picture first.');
    if (!PICTURE_WIDTHS.has(width)) throw new Error('Choose one of the picture sizes.');
    return { id: String(value.id), name: String(value.name).slice(0, 255), width };
  };
  const tableRows = value => {
    const rows = Array.isArray(value) ? value.filter(Array.isArray) : [];
    const width = Math.max(0, ...rows.map(row => row.length));
    if (!rows.length || !width || rows.length > 500 || width > 50) throw new Error('A table needs between 1 and 500 rows and 1 and 50 columns.');
    return rows.map(row => Array.from({ length: width }, (_, i) => String(row[i] ?? '').slice(0, 1000)));
  };
  const keptTable = (rows, more) => ({ rows, ...extras.tableMore(rows[0].length, more) });
  const EMPTY_TABLE = [
    ['', '', ''],
    ['', '', ''],
    ['', '', '']
  ];
  const WORKSPACE_TYPES = new Set(['personal', 'business']);
  const PAGE_TEMPLATES = new Map([
    ['blank', []],
    [
      'project-brief',
      [
        ['heading', 'Overview'],
        ['paragraph', 'Describe the project and the outcome it should deliver.'],
        ['heading', 'Objectives'],
        ['bullet', 'Add the outcomes this project needs to achieve.'],
        ['heading', 'Scope and deliverables'],
        ['paragraph', 'Record what is included and what will be delivered.'],
        ['heading', 'Milestones'],
        ['paragraph', 'Add key dates and checkpoints.'],
        ['heading', 'Risks and dependencies'],
        ['paragraph', 'Record risks, assumptions and dependencies.'],
        ['heading', 'Next actions'],
        ['checklist', '', []]
      ]
    ],
    [
      'meeting-notes',
      [
        ['heading', 'Meeting details'],
        ['paragraph', 'Date: Add the meeting date.'],
        ['paragraph', 'Attendees: Add names or roles.'],
        ['heading', 'Agenda'],
        ['bullet', 'Add the first discussion topic.'],
        ['heading', 'Discussion'],
        ['paragraph', 'Record the important points discussed.'],
        ['heading', 'Decisions'],
        ['paragraph', 'Record decisions and their rationale.'],
        ['heading', 'Follow-up actions'],
        ['checklist', '', []]
      ]
    ],
    [
      'decision-record',
      [
        ['heading', 'Context'],
        ['paragraph', 'What prompted this decision?'],
        ['heading', 'Options considered'],
        ['bullet', 'List the options and relevant trade-offs.'],
        ['heading', 'Decision'],
        ['paragraph', 'Record the chosen option.'],
        ['heading', 'Rationale'],
        ['paragraph', 'Explain why this option was selected.'],
        ['heading', 'Consequences'],
        ['paragraph', 'Record expected outcomes and follow-up.'],
        ['heading', 'Owner and review date'],
        ['paragraph', 'Add the responsible person or role and a review date.']
      ]
    ],
    [
      'procedure',
      [
        ['heading', 'Purpose'],
        ['paragraph', 'Describe the purpose and intended outcome.'],
        ['heading', 'Owner'],
        ['paragraph', 'Add the responsible person or role.'],
        ['heading', 'Before you begin'],
        ['bullet', 'List required information, access or materials.'],
        ['heading', 'Steps'],
        ['checklist', '', []],
        ['heading', 'Review'],
        ['paragraph', 'Add the review date and any notes.']
      ]
    ],
    [
      'personal-plan',
      [
        ['heading', 'What I want to achieve'],
        ['paragraph', 'Describe your goal and why it matters.'],
        ['heading', 'Steps'],
        ['checklist', '', []],
        ['heading', 'Helpful resources'],
        ['bullet', 'Add a useful link, note or reference.'],
        ['heading', 'Review'],
        ['paragraph', 'Record progress and the next step.']
      ]
    ]
  ]);
  const RESOURCE_EXTENSIONS = new Set([
    '.docx',
    '.xlsx',
    '.xlsm',
    '.csv',
    '.tsv',
    '.pptx',
    '.txt',
    '.md',
    '.pdf',
    '.png',
    '.jpg',
    '.jpeg',
    '.webp',
    '.gif',
    '.mp3',
    '.wav',
    '.m4a',
    '.mp4',
    '.mov'
  ]);
  const RESOURCE_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const MAX_RESOURCE_BYTES = 100 * 1024 * 1024;
  const makeId = p => globalThis.crypto?.randomUUID?.() || `${p}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const stamp = v => {
    const d = v instanceof Date ? v : new Date(v || Date.now());
    if (Number.isNaN(d.getTime())) throw new Error('A valid date and time is required.');
    return d.toISOString();
  };
  const required = (v, label, max = 120) => {
    const s = String(v ?? '').trim();
    if (!s) throw new Error(`${label} is required.`);
    if (s.length > max) throw new Error(`${label} is too long.`);
    return s;
  };
  function clone(w) {
    if (!w || !w.id || !Array.isArray(w.pages)) throw new Error('A valid workspace is required.');
    return {
      ...w,
      pages: w.pages.map(p => ({ ...p, blocks: (Array.isArray(p.blocks) ? p.blocks : []).map(b => ({ ...b, items: b.items?.map(i => ({ ...i })) || [] })) })),
      projects: Array.isArray(w.projects) ? w.projects.map(project => ({ ...project })) : [],
      clients: Array.isArray(w.clients)
        ? w.clients.map(client => ({ ...client, projectIds: Array.isArray(client.projectIds) ? [...client.projectIds] : [] }))
        : [],
      meetings: Array.isArray(w.meetings) ? w.meetings.map(meeting => ({ ...meeting })) : [],
      operations: Array.isArray(w.operations) ? w.operations.map(operation => ({ ...operation })) : [],
      goals: Array.isArray(w.goals) ? w.goals.map(goal => ({ ...goal })) : [],
      resources: Array.isArray(w.resources)
        ? w.resources.map(resource => ({
            id: resource.id,
            title: resource.title,
            fileName: resource.fileName,
            extension: resource.extension,
            size: resource.size,
            modifiedAt: resource.modifiedAt,
            category: resource.category,
            description: resource.description,
            projectIds: Array.isArray(resource.projectIds) ? [...resource.projectIds] : [],
            createdAt: resource.createdAt,
            updatedAt: resource.updatedAt
          }))
        : []
    };
  }
  function findPage(w, id) {
    const p = w.pages.find(x => x.id === id);
    if (!p) throw new Error('Page not found.');
    return p;
  }
  function findBlock(p, id) {
    const b = p.blocks.find(x => x.id === id);
    if (!b) throw new Error('Block not found.');
    return b;
  }
  function createWorkspace(input = {}, opts = {}) {
    const now = stamp(opts.now),
      name = required(input.name, 'Workspace name'),
      type = input.type ?? 'personal';
    if (!WORKSPACE_TYPES.has(type)) throw new Error('Workspace type must be Personal or Business.');
    const templates =
      type === 'business'
        ? [
            ['Business overview', 'Business overview', 'Your local home for business priorities, active projects and important decisions.'],
            ['Clients and contacts', 'Clients and contacts', 'Manage local organisations, contacts, relationship notes and links to Business projects.'],
            [
              'Projects',
              'Projects',
              'Track local project briefs, ownership, status, priority and due dates. Use Brightdesk Planner for detailed schedules and task planning.'
            ],
            ['Meetings and decisions', 'Meetings and decisions', 'Record agendas, meeting notes, decisions and follow-up actions.'],
            ['Operations and procedures', 'Operations and procedures', 'Organise business procedures, policies, onboarding notes and repeatable checklists.'],
            ['Goals and planning', 'Goals and planning', 'Set out business objectives, initiatives, review notes and progress.'],
            ['Resources', 'Resources', 'Keep local business files linked to the projects they support. Files stay on this device.']
          ]
        : [['Getting started', 'Welcome to your workspace', 'Bring notes, checklists and project information together here.']];
    const pages = templates.map(([title, heading, body], index) => ({
      id: index === 0 ? opts.pageId || makeId('page') : makeId('page'),
      title,
      ...(type === 'business' && title === 'Projects'
        ? { kind: 'business-projects' }
        : type === 'business' && title === 'Clients and contacts'
          ? { kind: 'business-clients' }
          : type === 'business' && title === 'Meetings and decisions'
            ? { kind: 'business-meetings' }
            : type === 'business' && title === 'Business overview'
              ? { kind: 'business-overview' }
              : type === 'business' && title === 'Operations and procedures'
                ? { kind: 'business-operations' }
                : type === 'business' && title === 'Goals and planning'
                  ? { kind: 'business-goals' }
                  : type === 'business' && title === 'Resources'
                    ? { kind: 'business-resources' }
                    : {}),
      blocks: [
        { id: makeId('block'), type: 'heading', content: heading, items: [] },
        { id: makeId('block'), type: 'paragraph', content: body, items: [] }
      ],
      createdAt: now,
      updatedAt: now
    }));
    return {
      id: opts.id || makeId('workspace'),
      name,
      type,
      description: String(input.description ?? ''),
      pages,
      projects: [],
      clients: [],
      meetings: [],
      operations: [],
      goals: [],
      resources: [],
      createdAt: now,
      updatedAt: now
    };
  }
  function migrateWorkspaces(items) {
    if (!Array.isArray(items)) return [];
    return items
      .filter(w => w && w.id && Array.isArray(w.pages) && w.pages.length)
      .map(w => {
        const type = WORKSPACE_TYPES.has(w.type) ? w.type : 'personal';
        const pages = w.pages.map(page => ({
          ...page,
          ...(type === 'business' && page.title === 'Projects' && !page.kind
            ? { kind: 'business-projects' }
            : type === 'business' && page.title === 'Clients and contacts' && !page.kind
              ? { kind: 'business-clients' }
              : type === 'business' && page.title === 'Meetings and decisions' && !page.kind
                ? { kind: 'business-meetings' }
                : type === 'business' && page.title === 'Business overview' && !page.kind
                  ? { kind: 'business-overview' }
                  : type === 'business' && page.title === 'Operations and procedures' && !page.kind
                    ? { kind: 'business-operations' }
                    : type === 'business' && page.title === 'Goals and planning' && !page.kind
                      ? { kind: 'business-goals' }
                      : type === 'business' && page.title === 'Resources' && !page.kind
                        ? { kind: 'business-resources' }
                        : {})
        }));
        if (type === 'business' && !pages.some(page => page.kind === 'business-resources' || page.title === 'Resources')) {
          const createdAt = stamp(w.updatedAt || Date.now());
          pages.push({
            id: makeId('page'),
            title: 'Resources',
            kind: 'business-resources',
            blocks: [
              { id: makeId('block'), type: 'heading', content: 'Resources', items: [] },
              {
                id: makeId('block'),
                type: 'paragraph',
                content: 'Keep local business files linked to the projects they support. Files stay on this device.',
                items: []
              }
            ],
            createdAt,
            updatedAt: createdAt
          });
        }
        const projects = Array.isArray(w.projects)
          ? w.projects.filter(project => project && project.id && typeof project.title === 'string').map(project => ({ ...project }))
          : [];
        const projectIds = new Set(projects.map(project => project.id));
        const clients = Array.isArray(w.clients)
          ? w.clients
              .filter(client => client && client.id && typeof client.name === 'string')
              .map(client => ({ ...client, projectIds: Array.isArray(client.projectIds) ? client.projectIds.filter(id => projectIds.has(id)) : [] }))
          : [];
        const meetings = Array.isArray(w.meetings)
          ? w.meetings.filter(meeting => meeting && meeting.id && typeof meeting.title === 'string').map(meeting => ({ ...meeting }))
          : [];
        const operations = Array.isArray(w.operations)
          ? w.operations.filter(operation => operation && operation.id && typeof operation.title === 'string').map(operation => ({ ...operation }))
          : [];
        const goals = Array.isArray(w.goals) ? w.goals.filter(goal => goal && goal.id && typeof goal.title === 'string').map(goal => ({ ...goal })) : [];
        const resources = Array.isArray(w.resources)
          ? w.resources
              .filter(
                resource =>
                  resource &&
                  typeof resource.id === 'string' &&
                  RESOURCE_ID_PATTERN.test(resource.id) &&
                  typeof resource.title === 'string' &&
                  String(resource.title).trim() &&
                  typeof resource.fileName === 'string' &&
                  !resource.fileName.includes('/') &&
                  !resource.fileName.includes(String.fromCharCode(92)) &&
                  !Array.from(resource.fileName).some(character => character.charCodeAt(0) < 32) &&
                  typeof resource.extension === 'string' &&
                  RESOURCE_EXTENSIONS.has(resource.extension) &&
                  resource.fileName.toLowerCase().endsWith(resource.extension) &&
                  Number.isSafeInteger(resource.size) &&
                  resource.size >= 0 &&
                  resource.size <= MAX_RESOURCE_BYTES
              )
              .map(resource => ({
                id: resource.id,
                title: String(resource.title).trim().slice(0, 180),
                fileName: String(resource.fileName).slice(0, 255),
                extension: resource.extension,
                size: resource.size,
                modifiedAt: typeof resource.modifiedAt === 'string' ? resource.modifiedAt : '',
                category: String(resource.category ?? '')
                  .trim()
                  .slice(0, 100),
                description: String(resource.description ?? '')
                  .trim()
                  .slice(0, 2000),
                projectIds: Array.isArray(resource.projectIds) ? resource.projectIds.filter(id => projectIds.has(id)) : [],
                createdAt: typeof resource.createdAt === 'string' ? resource.createdAt : '',
                updatedAt: typeof resource.updatedAt === 'string' ? resource.updatedAt : ''
              }))
          : [];
        return { ...w, type, pages, projects, clients, meetings, operations, goals, resources };
      });
  }
  function renameWorkspace(w, name, opts = {}) {
    const n = clone(w);
    n.name = required(name, 'Workspace name');
    n.updatedAt = stamp(opts.now);
    return n;
  }
  function addPage(w, input = {}, opts = {}) {
    const n = clone(w),
      title = required(input.title, 'Page title'),
      template = String(input.template ?? 'blank');
    if (!PAGE_TEMPLATES.has(template)) throw new Error('Choose a valid page template.');
    if (n.pages.some(p => p.title.toLowerCase() === title.toLowerCase())) throw new Error('A page with that title already exists.');
    if (input.parentId) findPage(n, input.parentId);
    const now = stamp(opts.now),
      blocks = PAGE_TEMPLATES.get(template).map(([type, content, items]) => normalizeBlock({ type, content, items: items || [] }));
    n.pages.push({
      id: opts.id || makeId('page'),
      title,
      blocks,
      template,
      ...(input.parentId ? { parentId: input.parentId } : {}),
      createdAt: now,
      updatedAt: now
    });
    n.updatedAt = now;
    return n;
  }
  function renamePage(w, id, title, opts = {}) {
    const n = clone(w),
      page = findPage(n, id),
      next = required(title, 'Page title');
    if (n.pages.some(p => p.id !== id && p.title.toLowerCase() === next.toLowerCase())) throw new Error('A page with that title already exists.');
    renameMentions(n, id, next);
    page.title = next;
    page.updatedAt = stamp(opts.now);
    n.updatedAt = page.updatedAt;
    return n;
  }
  // Every "@Old name" follows the page. Words that only look like the name stay as they are.
  function renameMentions(n, id, title) {
    const names = { pages: n.pages.map(p => ({ id: p.id, title: p.title })), people: n.people || [] };
    const next = (text, most) => {
      const words = links.renameIn(text, names, id, title);
      return words.length > most ? text : words;
    };
    for (const p of n.pages)
      for (const b of p.blocks) {
        b.content = next(b.content || '', 10000);
        b.items.forEach(i => {
          i.text = next(i.text, 500);
        });
      }
  }
  function movePage(w, id, parentId, opts = {}) {
    const n = clone(w),
      page = findPage(n, id);
    if (parentId) {
      findPage(n, parentId);
      if (parentId === id || links.isInside(n.pages, parentId, id)) throw new Error('A page cannot go inside itself.');
      page.parentId = parentId;
    } else delete page.parentId;
    page.updatedAt = stamp(opts.now);
    n.updatedAt = page.updatedAt;
    return n;
  }
  function addPerson(w, name, opts = {}) {
    const n = clone(w),
      next = required(name, 'Name'),
      people = n.people || [];
    if (people.some(p => p.toLowerCase() === next.toLowerCase())) return n;
    if (people.length >= 1000) throw new Error('A workspace can keep 1000 people.');
    n.people = [...people, next];
    n.updatedAt = stamp(opts.now);
    return n;
  }
  const picturesIn = items => items.flatMap(w => w.pages.flatMap(p => [p.cover, ...(p.blocks || [])].flatMap(b => (b?.picture ? [b.picture.id] : []))));
  function setLooks(w, id, patch = {}, opts = {}) {
    const n = clone(w),
      page = findPage(n, id),
      looks = extras.cleanLooks({ icon: page.icon, cover: page.cover, favourite: page.favourite, ...patch });
    for (const key of ['icon', 'cover', 'favourite']) delete page[key];
    Object.assign(page, looks);
    n.updatedAt = stamp(opts.now);
    return n;
  }
  // Shows the same piece on another page. From then on a change to one changes all of them, see keepSame.
  function shareBlock(w, pageId, blockId, toPageId, opts = {}) {
    const n = clone(w),
      block = findBlock(findPage(n, pageId), blockId),
      target = findPage(n, toPageId);
    if (block.shareId && target.blocks.some(b => b.shareId === block.shareId)) throw new Error('It is already on that page.');
    block.shareId ||= makeId('share');
    const { comments: _comments, folded: _folded, ...copy } = structuredClone(block);
    target.blocks.push({ ...copy, id: opts.id || makeId('block') });
    target.updatedAt = stamp(opts.now);
    n.updatedAt = target.updatedAt;
    return n;
  }
  function letGoBlock(w, pageId, blockId, opts = {}) {
    const n = clone(w),
      block = findBlock(findPage(n, pageId), blockId),
      { shareId } = block;
    delete block.shareId;
    const left = n.pages.flatMap(p => p.blocks).filter(b => shareId && b.shareId === shareId);
    if (left.length === 1) delete left[0].shareId;
    n.updatedAt = stamp(opts.now);
    return n;
  }
  // The pages inside a deleted page are kept. They move up to where it was.
  function deletePage(w, id, opts = {}) {
    const n = clone(w);
    if (n.pages.length === 1) throw new Error('A workspace must keep at least one page.');
    const gone = findPage(n, id);
    n.pages = n.pages.filter(p => p.id !== id);
    n.pages.forEach(p => {
      if (p.parentId !== id) return;
      if (gone.parentId) p.parentId = gone.parentId;
      else delete p.parentId;
    });
    n.updatedAt = stamp(opts.now);
    return n;
  }
  function normalizeBlock(input = {}, opts = {}) {
    const type = input.type || 'paragraph';
    if (!BLOCK_TYPES.has(type)) throw new Error('Unsupported block type.');
    let content = String(input.content ?? '');
    if (type === 'table') return { id: opts.id || makeId('block'), type, content: '', items: [], ...keptTable(tableRows(input.rows || EMPTY_TABLE), input) };
    if (type === 'contents') return { id: opts.id || makeId('block'), type, content: '', items: [] };
    if (type === 'picture')
      return {
        id: opts.id || makeId('block'),
        type,
        content: content.trim().slice(0, 500),
        items: [],
        picture: pictureOf(input.picture, input.picture?.width)
      };
    if (parts.TYPES.includes(type))
      return { id: opts.id || makeId('block'), type, content: type === 'code' ? content.slice(0, 10000) : '', items: [], data: parts.clean(type, input.data) };
    if (type !== 'divider' && type !== 'checklist') content = required(content, 'Block content', 10000);
    if (type === 'divider') content = '';
    const items =
      type === 'checklist'
        ? Array.isArray(input.items)
          ? input.items.map((item, i) => ({
              id: opts.itemIds?.[i] || makeId('item'),
              text: required(typeof item === 'string' ? item : item.text, 'Checklist item', 500),
              checked: typeof item === 'object' && item.checked === true
            }))
          : []
        : [];
    return { id: opts.id || makeId('block'), type, content, items };
  }
  function addBlock(w, pageId, input = {}, opts = {}) {
    const n = clone(w),
      page = findPage(n, pageId),
      block = normalizeBlock(input, opts),
      now = stamp(opts.now),
      after = page.blocks.findIndex(item => item.id === opts.afterId);
    page.blocks.splice(after < 0 ? page.blocks.length : after + 1, 0, block);
    if (block.type !== 'heading') parts.unfoldAround(page.blocks, block.id);
    page.updatedAt = now;
    n.updatedAt = now;
    return n;
  }
  // The block keeps its place and its name on the page, so only what it holds changes.
  function convertBlock(w, pageId, blockId, input = {}, opts = {}) {
    const n = clone(w),
      page = findPage(n, pageId),
      i = page.blocks.indexOf(findBlock(page, blockId));
    const { comments, shareId } = page.blocks[i];
    page.blocks[i] = { ...normalizeBlock(input, { ...opts, id: blockId }), ...(comments ? { comments } : {}), ...(shareId ? { shareId } : {}) };
    page.updatedAt = stamp(opts.now);
    n.updatedAt = page.updatedAt;
    return n;
  }
  function updateBlock(w, pageId, blockId, patch = {}, opts = {}) {
    const n = clone(w),
      page = findPage(n, pageId),
      block = findBlock(page, blockId);
    if (block.type === 'table') {
      const kept = keptTable(patch.rows ? tableRows(patch.rows) : block.rows, { totals: block.totals, filters: block.filters, ...patch });
      delete block.totals;
      delete block.filters;
      Object.assign(block, kept);
    }
    if (block.type === 'picture' && Object.hasOwn(patch, 'width')) block.picture = pictureOf(block.picture, patch.width);
    if (parts.TYPES.includes(block.type) && Object.hasOwn(patch, 'data')) block.data = parts.clean(block.type, patch.data);
    if (Object.hasOwn(patch, 'content'))
      block.content =
        block.type === 'code'
          ? String(patch.content ?? '').slice(0, 10000)
          : parts.TYPES.includes(block.type)
            ? ''
            : block.type === 'picture'
              ? String(patch.content).trim().slice(0, 500)
              : ['divider', 'contents', 'table'].includes(block.type)
                ? ''
                : required(patch.content, 'Block content', 10000);
    page.updatedAt = stamp(opts.now);
    n.updatedAt = page.updatedAt;
    return n;
  }
  // A change to one line, with the page and the workspace marked as changed.
  function onBlock(w, pageId, blockId, opts, change) {
    const n = clone(w),
      page = findPage(n, pageId),
      block = findBlock(page, blockId);
    change(block, page);
    page.updatedAt = stamp(opts.now);
    n.updatedAt = page.updatedAt;
    return n;
  }
  const foldBlock = (w, pageId, blockId, isFolded, opts = {}) =>
    onBlock(w, pageId, blockId, opts, block => {
      if (block.type !== 'heading') throw new Error('Only a heading can be folded.');
      parts.setFolded(block, isFolded);
    });
  function foldSections(w, pageId, isFolded, opts = {}) {
    const n = clone(w),
      page = findPage(n, pageId);
    parts.foldAll(page.blocks, isFolded);
    page.updatedAt = stamp(opts.now);
    n.updatedAt = page.updatedAt;
    return n;
  }
  const addComment = (w, pageId, blockId, { text, by, to } = {}, opts = {}) =>
    onBlock(w, pageId, blockId, opts, block => {
      const said = parts.say(text, by, stamp(opts.now)),
        comments = block.comments || [];
      if (!to) {
        block.comments = [...comments, { ...said, done: false, replies: [] }];
        return;
      }
      if (!comments.some(c => c.id === to)) throw new Error('This comment is no longer there.');
      block.comments = comments.map(c => (c.id === to ? { ...c, replies: [...c.replies, said] } : c));
    });
  const settleComment = (w, pageId, blockId, id, done, opts = {}) =>
    onBlock(w, pageId, blockId, opts, block => {
      block.comments = (block.comments || []).map(c => (c.id === id ? { ...c, done: done === true } : c));
    });
  const deleteComment = (w, pageId, blockId, id, opts = {}) =>
    onBlock(w, pageId, blockId, opts, block => {
      const left = (block.comments || []).filter(c => c.id !== id).map(c => ({ ...c, replies: c.replies.filter(r => r.id !== id) }));
      if (left.length) block.comments = left;
      else delete block.comments;
    });
  function deleteBlock(w, pageId, blockId, opts = {}) {
    const n = clone(w),
      page = findPage(n, pageId);
    if (!page.blocks.some(b => b.id === blockId)) throw new Error('Block not found.');
    page.blocks = page.blocks.filter(b => b.id !== blockId);
    page.updatedAt = stamp(opts.now);
    n.updatedAt = page.updatedAt;
    return n;
  }
  function moveBlock(w, pageId, blockId, direction, opts = {}) {
    const n = clone(w),
      page = findPage(n, pageId),
      i = page.blocks.findIndex(b => b.id === blockId);
    if (i < 0) throw new Error('Block not found.');
    if (!['up', 'down'].includes(direction)) throw new Error('Choose up or down.');
    const j = direction === 'up' ? i - 1 : i + 1;
    if (j >= 0 && j < page.blocks.length) [page.blocks[i], page.blocks[j]] = [page.blocks[j], page.blocks[i]];
    page.updatedAt = stamp(opts.now);
    n.updatedAt = page.updatedAt;
    return n;
  }
  function addChecklistItem(w, pageId, blockId, text, opts = {}) {
    const n = clone(w),
      page = findPage(n, pageId),
      block = findBlock(page, blockId);
    if (block.type !== 'checklist') throw new Error('That block is not a checklist.');
    block.items.push({ id: opts.id || makeId('item'), text: required(text, 'Checklist item', 500), checked: false });
    page.updatedAt = stamp(opts.now);
    n.updatedAt = page.updatedAt;
    return n;
  }
  function updateChecklistItem(w, pageId, blockId, itemId, patch = {}, opts = {}) {
    const n = clone(w),
      page = findPage(n, pageId),
      block = findBlock(page, blockId);
    if (block.type !== 'checklist') throw new Error('That block is not a checklist.');
    const item = block.items.find(i => i.id === itemId);
    if (!item) throw new Error('Checklist item not found.');
    if (Object.hasOwn(patch, 'text')) item.text = required(patch.text, 'Checklist item', 500);
    if (Object.hasOwn(patch, 'checked')) item.checked = patch.checked === true;
    page.updatedAt = stamp(opts.now);
    n.updatedAt = page.updatedAt;
    return n;
  }
  function toggleChecklistItem(w, pageId, blockId, itemId, checked, opts = {}) {
    return updateChecklistItem(w, pageId, blockId, itemId, { checked }, opts);
  }
  function deleteChecklistItem(w, pageId, blockId, itemId, opts = {}) {
    const n = clone(w),
      page = findPage(n, pageId),
      block = findBlock(page, blockId);
    if (block.type !== 'checklist') throw new Error('That block is not a checklist.');
    if (!block.items.some(i => i.id === itemId)) throw new Error('Checklist item not found.');
    block.items = block.items.filter(i => i.id !== itemId);
    page.updatedAt = stamp(opts.now);
    n.updatedAt = page.updatedAt;
    return n;
  }
  function deleteWorkspace(workspaces, id) {
    if (!Array.isArray(workspaces)) throw new Error('A workspace list is required.');
    const target = workspaces.find(w => w.id === id);
    if (!target) throw new Error('Workspace not found.');
    const type = WORKSPACE_TYPES.has(target.type) ? target.type : 'personal';
    if (workspaces.filter(w => (WORKSPACE_TYPES.has(w.type) ? w.type : 'personal') === type).length <= 1)
      throw new Error('Keep at least one ' + type + ' workspace.');
    return workspaces.filter(w => w.id !== id);
  }
  // Everything a page search looks through. The Rust search and the JavaScript search both use it.
  function searchFields(p) {
    return [p.title, ...p.blocks.flatMap(b => [b.content, parts.words(b), ...(b.rows?.flat() || []), ...b.items.map(i => i.text)])].map(value => String(value ?? ''));
  }
  function searchPages(w, query, matchedPageIds) {
    const q = String(query || '')
      .trim()
      .toLowerCase();
    const matched = Array.isArray(matchedPageIds) ? new Set(matchedPageIds) : null;
    return w.pages
      .filter(p => !q || (matched ? matched.has(p.id) : searchFields(p).some(words => words.toLowerCase().includes(q))))
      .map(p => ({ ...p, blocks: p.blocks.map(b => ({ ...b, items: b.items.map(i => ({ ...i })) })) }));
  }
  const PROJECT_STATUSES = new Set(['not-started', 'in-progress', 'on-hold', 'completed']);
  const PROJECT_PRIORITIES = new Set(['low', 'normal', 'high']);
  function normalizeProjectDate(value) {
    if (value === undefined || value === null || value === '') return '';
    const date = String(value).trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Due date must use YYYY-MM-DD.');
    const parsed = new Date(date + 'T00:00:00.000Z');
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) throw new Error('Due date must be a valid calendar date.');
    return date;
  }
  function ensureBusinessWorkspace(w) {
    if (!w || w.type !== 'business') throw new Error('Business projects can only be stored in a Business workspace.');
  }
  function createProject(w, input = {}, opts = {}) {
    ensureBusinessWorkspace(w);
    const n = clone(w),
      title = required(input.title, 'Project title', 160);
    if (n.projects.some(project => project.title.toLowerCase() === title.toLowerCase())) throw new Error('A project with that title already exists.');
    const status = input.status ?? 'not-started',
      priority = input.priority ?? 'normal';
    if (!PROJECT_STATUSES.has(status)) throw new Error('Choose a valid project status.');
    if (!PROJECT_PRIORITIES.has(priority)) throw new Error('Choose a valid project priority.');
    const now = stamp(opts.now);
    const project = {
      id: opts.id || makeId('project'),
      title,
      description: String(input.description ?? '')
        .trim()
        .slice(0, 4000),
      status,
      priority,
      dueDate: normalizeProjectDate(input.dueDate),
      createdAt: now,
      updatedAt: now
    };
    n.projects.push(project);
    n.updatedAt = now;
    return n;
  }
  function updateProject(w, projectId, patch = {}, opts = {}) {
    ensureBusinessWorkspace(w);
    const n = clone(w),
      project = n.projects.find(item => item.id === projectId);
    if (!project) throw new Error('Project not found.');
    if (Object.hasOwn(patch, 'title')) {
      const title = required(patch.title, 'Project title', 160);
      if (n.projects.some(item => item.id !== projectId && item.title.toLowerCase() === title.toLowerCase()))
        throw new Error('A project with that title already exists.');
      project.title = title;
    }
    if (Object.hasOwn(patch, 'description'))
      project.description = String(patch.description ?? '')
        .trim()
        .slice(0, 4000);
    if (Object.hasOwn(patch, 'status')) {
      if (!PROJECT_STATUSES.has(patch.status)) throw new Error('Choose a valid project status.');
      project.status = patch.status;
    }
    if (Object.hasOwn(patch, 'priority')) {
      if (!PROJECT_PRIORITIES.has(patch.priority)) throw new Error('Choose a valid project priority.');
      project.priority = patch.priority;
    }
    if (Object.hasOwn(patch, 'dueDate')) project.dueDate = normalizeProjectDate(patch.dueDate);
    project.updatedAt = stamp(opts.now);
    n.updatedAt = project.updatedAt;
    return n;
  }
  function deleteProject(w, projectId, opts = {}) {
    ensureBusinessWorkspace(w);
    const n = clone(w);
    if (!n.projects.some(project => project.id === projectId)) throw new Error('Project not found.');
    n.projects = n.projects.filter(project => project.id !== projectId);
    const now = stamp(opts.now);
    n.clients = n.clients.map(client => {
      const projectIds = (client.projectIds || []).filter(id => id !== projectId);
      return projectIds.length === (client.projectIds || []).length ? client : { ...client, projectIds, updatedAt: now };
    });
    n.updatedAt = now;
    return n;
  }
  function searchProjects(w, query = '') {
    ensureBusinessWorkspace(w);
    const q = String(query ?? '')
      .trim()
      .toLowerCase();
    return (Array.isArray(w.projects) ? w.projects : [])
      .filter(
        project =>
          !q ||
          [project.title, project.description, project.status, project.priority, project.dueDate].some(value =>
            String(value ?? '')
              .toLowerCase()
              .includes(q)
          )
      )
      .map(project => ({ ...project }));
  }
  function ensureClientProjectLinks(w, projectIds) {
    if (projectIds === undefined) return [];
    if (!Array.isArray(projectIds)) throw new Error('Related projects must be a list.');
    const unique = [...new Set(projectIds.map(id => String(id)))];
    const available = new Set((w.projects || []).map(project => project.id));
    if (unique.some(id => !available.has(id))) throw new Error('Choose projects from this Business workspace.');
    return unique;
  }
  function normalizeClientEmail(value) {
    const email = String(value ?? '').trim();
    if (email) {
      const at = email.indexOf('@'),
        domain = email.slice(at + 1);
      if (at < 1 || !domain.includes('.') || domain.startsWith('.') || domain.endsWith('.') || email.includes(' ') || email.length > 254)
        throw new Error('Enter a valid email address.');
    }
    return email;
  }
  function createClient(w, input = {}, opts = {}) {
    ensureBusinessWorkspace(w);
    const n = clone(w),
      name = required(input.name, 'Client or organisation name', 160);
    const now = stamp(opts.now);
    const client = {
      id: opts.id || makeId('client'),
      name,
      contactName: String(input.contactName ?? '')
        .trim()
        .slice(0, 160),
      email: normalizeClientEmail(input.email),
      phone: String(input.phone ?? '')
        .trim()
        .slice(0, 80),
      notes: String(input.notes ?? '')
        .trim()
        .slice(0, 4000),
      projectIds: ensureClientProjectLinks(n, input.projectIds),
      createdAt: now,
      updatedAt: now
    };
    n.clients.push(client);
    n.updatedAt = now;
    return n;
  }
  function updateClient(w, clientId, patch = {}, opts = {}) {
    ensureBusinessWorkspace(w);
    const n = clone(w),
      client = n.clients.find(item => item.id === clientId);
    if (!client) throw new Error('Client or contact not found.');
    if (Object.hasOwn(patch, 'name')) client.name = required(patch.name, 'Client or organisation name', 160);
    if (Object.hasOwn(patch, 'contactName'))
      client.contactName = String(patch.contactName ?? '')
        .trim()
        .slice(0, 160);
    if (Object.hasOwn(patch, 'email')) client.email = normalizeClientEmail(patch.email);
    if (Object.hasOwn(patch, 'phone'))
      client.phone = String(patch.phone ?? '')
        .trim()
        .slice(0, 80);
    if (Object.hasOwn(patch, 'notes'))
      client.notes = String(patch.notes ?? '')
        .trim()
        .slice(0, 4000);
    if (Object.hasOwn(patch, 'projectIds')) client.projectIds = ensureClientProjectLinks(n, patch.projectIds);
    client.updatedAt = stamp(opts.now);
    n.updatedAt = client.updatedAt;
    return n;
  }
  function deleteClient(w, clientId, opts = {}) {
    ensureBusinessWorkspace(w);
    const n = clone(w);
    if (!n.clients.some(client => client.id === clientId)) throw new Error('Client or contact not found.');
    n.clients = n.clients.filter(client => client.id !== clientId);
    n.updatedAt = stamp(opts.now);
    return n;
  }
  function searchClients(w, query = '') {
    ensureBusinessWorkspace(w);
    const q = String(query ?? '')
      .trim()
      .toLowerCase();
    return (Array.isArray(w.clients) ? w.clients : [])
      .filter(
        client =>
          !q ||
          [client.name, client.contactName, client.email, client.phone, client.notes].some(value =>
            String(value ?? '')
              .toLowerCase()
              .includes(q)
          )
      )
      .map(client => ({ ...client, projectIds: Array.isArray(client.projectIds) ? [...client.projectIds] : [] }));
  }
  const MEETING_KINDS = new Set(['meeting', 'decision']);
  function normalizeMeetingDate(value) {
    if (value === undefined || value === null || value === '') return '';
    const date = String(value).trim(),
      parts = date.split('-');
    if (parts.length !== 3 || parts[0].length !== 4 || parts[1].length !== 2 || parts[2].length !== 2) throw new Error('Date must use YYYY-MM-DD.');
    const parsed = new Date(date + 'T00:00:00.000Z');
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) throw new Error('Date must be a valid calendar date.');
    return date;
  }
  function createMeeting(w, input = {}, opts = {}) {
    ensureBusinessWorkspace(w);
    const n = clone(w),
      kind = input.kind ?? 'meeting',
      title = required(input.title, 'Meeting or decision title', 160);
    if (!MEETING_KINDS.has(kind)) throw new Error('Choose Meeting or Decision.');
    const now = stamp(opts.now);
    const record = {
      id: opts.id || makeId('meeting'),
      kind,
      title,
      date: normalizeMeetingDate(input.date),
      attendees: String(input.attendees ?? '')
        .trim()
        .slice(0, 2000),
      agenda: String(input.agenda ?? '')
        .trim()
        .slice(0, 4000),
      notes: String(input.notes ?? '')
        .trim()
        .slice(0, 8000),
      decision: String(input.decision ?? '')
        .trim()
        .slice(0, 4000),
      actions: String(input.actions ?? '')
        .trim()
        .slice(0, 4000),
      createdAt: now,
      updatedAt: now
    };
    n.meetings.push(record);
    n.updatedAt = now;
    return n;
  }
  function updateMeeting(w, meetingId, patch = {}, opts = {}) {
    ensureBusinessWorkspace(w);
    const n = clone(w),
      record = n.meetings.find(item => item.id === meetingId);
    if (!record) throw new Error('Meeting or decision record not found.');
    if (Object.hasOwn(patch, 'kind')) {
      if (!MEETING_KINDS.has(patch.kind)) throw new Error('Choose Meeting or Decision.');
      record.kind = patch.kind;
    }
    if (Object.hasOwn(patch, 'title')) record.title = required(patch.title, 'Meeting or decision title', 160);
    if (Object.hasOwn(patch, 'date')) record.date = normalizeMeetingDate(patch.date);
    if (Object.hasOwn(patch, 'attendees'))
      record.attendees = String(patch.attendees ?? '')
        .trim()
        .slice(0, 2000);
    if (Object.hasOwn(patch, 'agenda'))
      record.agenda = String(patch.agenda ?? '')
        .trim()
        .slice(0, 4000);
    if (Object.hasOwn(patch, 'notes'))
      record.notes = String(patch.notes ?? '')
        .trim()
        .slice(0, 8000);
    if (Object.hasOwn(patch, 'decision'))
      record.decision = String(patch.decision ?? '')
        .trim()
        .slice(0, 4000);
    if (Object.hasOwn(patch, 'actions'))
      record.actions = String(patch.actions ?? '')
        .trim()
        .slice(0, 4000);
    record.updatedAt = stamp(opts.now);
    n.updatedAt = record.updatedAt;
    return n;
  }
  function deleteMeeting(w, meetingId, opts = {}) {
    ensureBusinessWorkspace(w);
    const n = clone(w);
    if (!n.meetings.some(record => record.id === meetingId)) throw new Error('Meeting or decision record not found.');
    n.meetings = n.meetings.filter(record => record.id !== meetingId);
    n.updatedAt = stamp(opts.now);
    return n;
  }
  function searchMeetings(w, query = '') {
    ensureBusinessWorkspace(w);
    const q = String(query ?? '')
      .trim()
      .toLowerCase();
    return (Array.isArray(w.meetings) ? w.meetings : [])
      .filter(
        record =>
          !q ||
          [record.title, record.kind, record.date, record.attendees, record.agenda, record.notes, record.decision, record.actions].some(value =>
            String(value ?? '')
              .toLowerCase()
              .includes(q)
          )
      )
      .map(record => ({ ...record }));
  }
  const OPERATION_KINDS = new Set(['procedure', 'policy', 'onboarding', 'reference']);
  const OPERATION_STATUSES = new Set(['draft', 'active', 'review', 'retired']);
  function createOperation(w, input = {}, opts = {}) {
    ensureBusinessWorkspace(w);
    const n = clone(w),
      kind = input.kind ?? 'procedure',
      status = input.status ?? 'draft';
    const title = required(input.title, 'Procedure or policy title', 180);
    if (!OPERATION_KINDS.has(kind)) throw new Error('Choose a valid operation type.');
    if (!OPERATION_STATUSES.has(status)) throw new Error('Choose a valid operation status.');
    if (n.operations.some(item => item.title.toLowerCase() === title.toLowerCase())) throw new Error('An operation with that title already exists.');
    const now = stamp(opts.now);
    const record = {
      id: opts.id || makeId('operation'),
      kind,
      status,
      title,
      category: String(input.category ?? '')
        .trim()
        .slice(0, 100),
      owner: String(input.owner ?? '')
        .trim()
        .slice(0, 160),
      summary: String(input.summary ?? '')
        .trim()
        .slice(0, 4000),
      steps: String(input.steps ?? '')
        .trim()
        .slice(0, 12000),
      reviewDate: normalizeMeetingDate(input.reviewDate),
      createdAt: now,
      updatedAt: now
    };
    n.operations.push(record);
    n.updatedAt = now;
    return n;
  }
  function updateOperation(w, operationId, patch = {}, opts = {}) {
    ensureBusinessWorkspace(w);
    const n = clone(w),
      record = n.operations.find(item => item.id === operationId);
    if (!record) throw new Error('Operation record not found.');
    if (Object.hasOwn(patch, 'kind')) {
      if (!OPERATION_KINDS.has(patch.kind)) throw new Error('Choose a valid operation type.');
      record.kind = patch.kind;
    }
    if (Object.hasOwn(patch, 'status')) {
      if (!OPERATION_STATUSES.has(patch.status)) throw new Error('Choose a valid operation status.');
      record.status = patch.status;
    }
    if (Object.hasOwn(patch, 'title')) {
      const title = required(patch.title, 'Procedure or policy title', 180);
      if (n.operations.some(item => item.id !== operationId && item.title.toLowerCase() === title.toLowerCase()))
        throw new Error('An operation with that title already exists.');
      record.title = title;
    }
    if (Object.hasOwn(patch, 'category'))
      record.category = String(patch.category ?? '')
        .trim()
        .slice(0, 100);
    if (Object.hasOwn(patch, 'owner'))
      record.owner = String(patch.owner ?? '')
        .trim()
        .slice(0, 160);
    if (Object.hasOwn(patch, 'summary'))
      record.summary = String(patch.summary ?? '')
        .trim()
        .slice(0, 4000);
    if (Object.hasOwn(patch, 'steps'))
      record.steps = String(patch.steps ?? '')
        .trim()
        .slice(0, 12000);
    if (Object.hasOwn(patch, 'reviewDate')) record.reviewDate = normalizeMeetingDate(patch.reviewDate);
    record.updatedAt = stamp(opts.now);
    n.updatedAt = record.updatedAt;
    return n;
  }
  function deleteOperation(w, operationId, opts = {}) {
    ensureBusinessWorkspace(w);
    const n = clone(w);
    if (!n.operations.some(item => item.id === operationId)) throw new Error('Operation record not found.');
    n.operations = n.operations.filter(item => item.id !== operationId);
    n.updatedAt = stamp(opts.now);
    return n;
  }
  function searchOperations(w, query = '') {
    ensureBusinessWorkspace(w);
    const q = String(query ?? '')
      .trim()
      .toLowerCase();
    return (Array.isArray(w.operations) ? w.operations : [])
      .filter(
        item =>
          !q ||
          [item.kind, item.status, item.title, item.category, item.owner, item.summary, item.steps, item.reviewDate].some(value =>
            String(value ?? '')
              .toLowerCase()
              .includes(q)
          )
      )
      .map(item => ({ ...item }));
  }
  const GOAL_STATUSES = new Set(['planned', 'in-progress', 'at-risk', 'completed']);
  function normalizeGoalProgress(value) {
    const progress = Number(value ?? 0);
    if (!Number.isInteger(progress) || progress < 0 || progress > 100) throw new Error('Progress must be a whole number from 0 to 100.');
    return progress;
  }
  function createGoal(w, input = {}, opts = {}) {
    ensureBusinessWorkspace(w);
    const n = clone(w),
      title = required(input.title, 'Goal title', 180),
      status = input.status ?? 'planned';
    if (!GOAL_STATUSES.has(status)) throw new Error('Choose a valid goal status.');
    if (n.goals.some(goal => goal.title.toLowerCase() === title.toLowerCase())) throw new Error('A goal with that title already exists.');
    const now = stamp(opts.now);
    const goal = {
      id: opts.id || makeId('goal'),
      title,
      description: String(input.description ?? '')
        .trim()
        .slice(0, 4000),
      category: String(input.category ?? '')
        .trim()
        .slice(0, 100),
      status,
      progress: normalizeGoalProgress(input.progress),
      targetDate: normalizeMeetingDate(input.targetDate),
      successMeasure: String(input.successMeasure ?? '')
        .trim()
        .slice(0, 2000),
      createdAt: now,
      updatedAt: now
    };
    n.goals.push(goal);
    n.updatedAt = now;
    return n;
  }
  function updateGoal(w, goalId, patch = {}, opts = {}) {
    ensureBusinessWorkspace(w);
    const n = clone(w),
      goal = n.goals.find(item => item.id === goalId);
    if (!goal) throw new Error('Goal not found.');
    if (Object.hasOwn(patch, 'title')) {
      const title = required(patch.title, 'Goal title', 180);
      if (n.goals.some(item => item.id !== goalId && item.title.toLowerCase() === title.toLowerCase()))
        throw new Error('A goal with that title already exists.');
      goal.title = title;
    }
    if (Object.hasOwn(patch, 'description'))
      goal.description = String(patch.description ?? '')
        .trim()
        .slice(0, 4000);
    if (Object.hasOwn(patch, 'category'))
      goal.category = String(patch.category ?? '')
        .trim()
        .slice(0, 100);
    if (Object.hasOwn(patch, 'status')) {
      if (!GOAL_STATUSES.has(patch.status)) throw new Error('Choose a valid goal status.');
      goal.status = patch.status;
    }
    if (Object.hasOwn(patch, 'progress')) goal.progress = normalizeGoalProgress(patch.progress);
    if (Object.hasOwn(patch, 'targetDate')) goal.targetDate = normalizeMeetingDate(patch.targetDate);
    if (Object.hasOwn(patch, 'successMeasure'))
      goal.successMeasure = String(patch.successMeasure ?? '')
        .trim()
        .slice(0, 2000);
    goal.updatedAt = stamp(opts.now);
    n.updatedAt = goal.updatedAt;
    return n;
  }
  function deleteGoal(w, goalId, opts = {}) {
    ensureBusinessWorkspace(w);
    const n = clone(w);
    if (!n.goals.some(goal => goal.id === goalId)) throw new Error('Goal not found.');
    n.goals = n.goals.filter(goal => goal.id !== goalId);
    n.updatedAt = stamp(opts.now);
    return n;
  }
  function searchGoals(w, query = '') {
    ensureBusinessWorkspace(w);
    const q = String(query ?? '')
      .trim()
      .toLowerCase();
    return (Array.isArray(w.goals) ? w.goals : [])
      .filter(
        goal =>
          !q ||
          [goal.title, goal.description, goal.category, goal.status, goal.successMeasure, goal.targetDate].some(value =>
            String(value ?? '')
              .toLowerCase()
              .includes(q)
          )
      )
      .map(goal => ({ ...goal }));
  }
  function normalizeResourceId(value) {
    const id = String(value ?? '').trim();
    if (!RESOURCE_ID_PATTERN.test(id)) throw new Error('The selected file reference is invalid.');
    return id;
  }
  function normalizeResourceFileName(value, extension) {
    const fileName = required(value, 'File name', 255);
    if (
      fileName.includes('/') ||
      fileName.includes(String.fromCharCode(92)) ||
      Array.from(fileName).some(character => character.charCodeAt(0) < 32) ||
      fileName === '.' ||
      fileName === '..'
    )
      throw new Error('The selected file name is invalid.');
    if (!RESOURCE_EXTENSIONS.has(extension) || !fileName.toLowerCase().endsWith(extension)) throw new Error('The selected file type is not supported.');
    return fileName;
  }
  function createResource(w, input = {}, opts = {}) {
    ensureBusinessWorkspace(w);
    const n = clone(w),
      id = normalizeResourceId(input.id);
    if (n.resources.some(resource => resource.id === id)) throw new Error('This file is already linked to the current Business workspace.');
    const extension = String(input.extension ?? '')
      .trim()
      .toLowerCase();
    const fileName = normalizeResourceFileName(input.fileName, extension);
    const size = Number(input.size);
    if (!Number.isSafeInteger(size) || size < 0 || size > MAX_RESOURCE_BYTES) throw new Error('Workspace resources must be 100 MB or smaller.');
    const now = stamp(opts.now),
      modifiedAt = stamp(input.modifiedAt);
    const resource = {
      id,
      title: required(input.title, 'Resource title', 180),
      fileName,
      extension,
      size,
      modifiedAt,
      category: String(input.category ?? '')
        .trim()
        .slice(0, 100),
      description: String(input.description ?? '')
        .trim()
        .slice(0, 2000),
      projectIds: ensureClientProjectLinks(n, input.projectIds),
      createdAt: now,
      updatedAt: now
    };
    n.resources.push(resource);
    n.updatedAt = now;
    return n;
  }
  function updateResource(w, resourceId, patch = {}, opts = {}) {
    ensureBusinessWorkspace(w);
    const n = clone(w),
      id = normalizeResourceId(resourceId),
      resource = n.resources.find(item => item.id === id);
    if (!resource) throw new Error('Workspace resource reference not found.');
    const allowed = new Set(['title', 'category', 'description', 'projectIds']);
    for (const key of Object.keys(patch)) if (!allowed.has(key)) throw new Error('This resource field cannot be changed.');
    if (Object.hasOwn(patch, 'title')) resource.title = required(patch.title, 'Resource title', 180);
    if (Object.hasOwn(patch, 'category'))
      resource.category = String(patch.category ?? '')
        .trim()
        .slice(0, 100);
    if (Object.hasOwn(patch, 'description'))
      resource.description = String(patch.description ?? '')
        .trim()
        .slice(0, 2000);
    if (Object.hasOwn(patch, 'projectIds')) resource.projectIds = ensureClientProjectLinks(n, patch.projectIds);
    resource.updatedAt = stamp(opts.now);
    n.updatedAt = resource.updatedAt;
    return n;
  }
  function deleteResource(w, resourceId, opts = {}) {
    ensureBusinessWorkspace(w);
    const n = clone(w),
      id = normalizeResourceId(resourceId);
    if (!n.resources.some(resource => resource.id === id)) throw new Error('Workspace resource reference not found.');
    n.resources = n.resources.filter(resource => resource.id !== id);
    n.updatedAt = stamp(opts.now);
    return n;
  }
  function searchResources(w, query = '') {
    ensureBusinessWorkspace(w);
    const q = String(query ?? '')
      .trim()
      .toLowerCase();
    return (Array.isArray(w.resources) ? w.resources : [])
      .filter(
        resource =>
          !q ||
          [resource.title, resource.fileName, resource.extension, resource.category, resource.description].some(value =>
            String(value ?? '')
              .toLowerCase()
              .includes(q)
          )
      )
      .map(resource => ({ ...resource, projectIds: Array.isArray(resource.projectIds) ? [...resource.projectIds] : [] }));
  }
  const api = {
    foldBlock,
    foldSections,
    addComment,
    settleComment,
    deleteComment,
    createWorkspace,
    migrateWorkspaces,
    createProject,
    updateProject,
    deleteProject,
    searchProjects,
    createClient,
    updateClient,
    deleteClient,
    searchClients,
    createMeeting,
    updateMeeting,
    deleteMeeting,
    searchMeetings,
    createOperation,
    updateOperation,
    deleteOperation,
    searchOperations,
    createGoal,
    updateGoal,
    deleteGoal,
    searchGoals,
    createResource,
    updateResource,
    deleteResource,
    searchResources,
    renameWorkspace,
    addPage,
    movePage,
    addPerson,
    picturesIn,
    setLooks,
    shareBlock,
    letGoBlock,
    keepSame: extras.keepSame,
    renamePage,
    deletePage,
    addBlock,
    convertBlock,
    updateBlock,
    deleteBlock,
    moveBlock,
    addChecklistItem,
    updateChecklistItem,
    toggleChecklistItem,
    deleteChecklistItem,
    deleteWorkspace,
    searchFields,
    searchPages
  };
  if (typeof window !== 'undefined') window.BrightdeskWorkspaceService = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
