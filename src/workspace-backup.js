(function (root, factory) {
  const isNode = typeof module !== 'undefined' && module.exports;
  const api = factory(
    isNode ? require('./workspace-components.js') : root.BrightdeskWorkspaceParts,
    isNode ? require('./workspace-extras.js') : root.BrightdeskWorkspaceExtras
  );
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.BrightdeskWorkspaceBackup = api;
})(typeof window !== 'undefined' ? window : globalThis, function (parts, extras) {
  'use strict';

  const FORMAT = 'brightdesk-workspace-backup';
  const VERSION = 1;
  const MAX_BACKUP_BYTES = 200 * 1024 * 1024;
  const PICTURE = /^data:image\/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
  const MAX_WORKSPACES = 500;
  const MAX_PAGES = 500;
  const MAX_BLOCKS_PER_PAGE = 1000;
  const MAX_RECORDS_PER_TYPE = 10000;
  const MAX_RESOURCE_BYTES = 100 * 1024 * 1024;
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
  const PAGE_TEMPLATES = new Set(['blank', 'project-brief', 'meeting-notes', 'decision-record', 'procedure', 'personal-plan']);
  const PAGE_KINDS = new Set([
    'business-overview',
    'business-projects',
    'business-clients',
    'business-meetings',
    'business-operations',
    'business-goals',
    'business-resources'
  ]);
  const PROJECT_STATUSES = new Set(['not-started', 'in-progress', 'on-hold', 'completed']);
  const PROJECT_PRIORITIES = new Set(['low', 'normal', 'high']);
  const MEETING_KINDS = new Set(['meeting', 'decision']);
  const OPERATION_KINDS = new Set(['procedure', 'policy', 'onboarding', 'reference']);
  const OPERATION_STATUSES = new Set(['draft', 'active', 'review', 'retired']);
  const GOAL_STATUSES = new Set(['planned', 'in-progress', 'at-risk', 'completed']);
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
  const RESOURCE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  function isObject(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }
  function text(value, label, max, optional = true) {
    if (value === undefined && optional) return undefined;
    if (typeof value !== 'string' || value.length > max) throw new Error(`${label} is invalid.`);
    return value;
  }
  function requiredText(value, label, max) {
    const result = text(value, label, max, false).trim();
    if (!result) throw new Error(`${label} is required.`);
    return result;
  }
  function id(value, label) {
    return requiredText(value, label, 128);
  }
  function optionalDate(value, label) {
    if (value === undefined || value === null || value === '') return '';
    const result = requiredText(value, label, 40);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(result) && Number.isNaN(Date.parse(result))) throw new Error(`${label} is invalid.`);
    if (/^\d{4}-\d{2}-\d{2}$/.test(result)) {
      const parsed = new Date(`${result}T00:00:00.000Z`);
      if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== result) throw new Error(`${label} is invalid.`);
    }
    return result;
  }
  function recordArray(value, label, maximum = MAX_RECORDS_PER_TYPE) {
    if (value === undefined) return [];
    if (!Array.isArray(value) || value.length > maximum) throw new Error(`${label} collection is invalid.`);
    return value;
  }
  function ensureUnique(records, label) {
    const values = new Set();
    for (const record of records) {
      if (values.has(record.id)) throw new Error(`${label} contains duplicate identifiers.`);
      values.add(record.id);
    }
    return values;
  }
  function cleanProject(value) {
    if (!isObject(value)) throw new Error('A project record is invalid.');
    const result = {
      id: id(value.id, 'Project identifier'),
      title: requiredText(value.title, 'Project title', 160),
      description: text(value.description ?? '', 'Project description', 4000, false),
      status: value.status ?? 'not-started',
      priority: value.priority ?? 'normal',
      dueDate: optionalDate(value.dueDate, 'Project due date'),
      createdAt: text(value.createdAt ?? '', 'Project creation date', 40, false),
      updatedAt: text(value.updatedAt ?? '', 'Project update date', 40, false)
    };
    if (!PROJECT_STATUSES.has(result.status) || !PROJECT_PRIORITIES.has(result.priority)) throw new Error('A project has an unsupported status or priority.');
    return result;
  }
  function cleanClient(value, projectIds) {
    if (!isObject(value)) throw new Error('A client or contact record is invalid.');
    const links = value.projectIds ?? [];
    if (!Array.isArray(links) || links.some(link => typeof link !== 'string' || !projectIds.has(link)))
      throw new Error('A client contains an invalid project link.');
    return {
      id: id(value.id, 'Client identifier'),
      name: requiredText(value.name, 'Client name', 160),
      contactName: text(value.contactName ?? '', 'Contact name', 160, false),
      email: text(value.email ?? '', 'Contact email', 254, false),
      phone: text(value.phone ?? '', 'Contact phone', 80, false),
      notes: text(value.notes ?? '', 'Client notes', 4000, false),
      projectIds: [...new Set(links)],
      createdAt: text(value.createdAt ?? '', 'Client creation date', 40, false),
      updatedAt: text(value.updatedAt ?? '', 'Client update date', 40, false)
    };
  }
  function cleanMeeting(value) {
    if (!isObject(value)) throw new Error('A meeting or decision record is invalid.');
    const kind = value.kind ?? 'meeting';
    if (!MEETING_KINDS.has(kind)) throw new Error('A meeting has an unsupported type.');
    return {
      id: id(value.id, 'Meeting identifier'),
      kind,
      title: requiredText(value.title, 'Meeting title', 160),
      date: optionalDate(value.date, 'Meeting date'),
      attendees: text(value.attendees ?? '', 'Meeting attendees', 2000, false),
      agenda: text(value.agenda ?? '', 'Meeting agenda', 4000, false),
      notes: text(value.notes ?? '', 'Meeting notes', 8000, false),
      decision: text(value.decision ?? '', 'Meeting decision', 4000, false),
      actions: text(value.actions ?? '', 'Meeting actions', 4000, false),
      createdAt: text(value.createdAt ?? '', 'Meeting creation date', 40, false),
      updatedAt: text(value.updatedAt ?? '', 'Meeting update date', 40, false)
    };
  }
  function cleanOperation(value) {
    if (!isObject(value)) throw new Error('An operation or procedure record is invalid.');
    const kind = value.kind ?? 'procedure',
      status = value.status ?? 'draft';
    if (!OPERATION_KINDS.has(kind) || !OPERATION_STATUSES.has(status)) throw new Error('An operation has an unsupported type or status.');
    return {
      id: id(value.id, 'Operation identifier'),
      kind,
      status,
      title: requiredText(value.title, 'Operation title', 180),
      category: text(value.category ?? '', 'Operation category', 100, false),
      owner: text(value.owner ?? '', 'Operation owner', 160, false),
      summary: text(value.summary ?? '', 'Operation summary', 4000, false),
      steps: text(value.steps ?? '', 'Operation details', 12000, false),
      reviewDate: optionalDate(value.reviewDate, 'Operation review date'),
      createdAt: text(value.createdAt ?? '', 'Operation creation date', 40, false),
      updatedAt: text(value.updatedAt ?? '', 'Operation update date', 40, false)
    };
  }
  function cleanGoal(value) {
    if (!isObject(value)) throw new Error('A business goal record is invalid.');
    const status = value.status ?? 'planned',
      progress = Number(value.progress ?? 0);
    if (!GOAL_STATUSES.has(status) || !Number.isInteger(progress) || progress < 0 || progress > 100) throw new Error('A goal has invalid progress or status.');
    return {
      id: id(value.id, 'Goal identifier'),
      title: requiredText(value.title, 'Goal title', 180),
      description: text(value.description ?? '', 'Goal description', 4000, false),
      category: text(value.category ?? '', 'Goal category', 100, false),
      status,
      progress,
      targetDate: optionalDate(value.targetDate, 'Goal target date'),
      successMeasure: text(value.successMeasure ?? '', 'Goal success measure', 2000, false),
      createdAt: text(value.createdAt ?? '', 'Goal creation date', 40, false),
      updatedAt: text(value.updatedAt ?? '', 'Goal update date', 40, false)
    };
  }
  function cleanResource(value, projectIds) {
    if (!isObject(value)) throw new Error('A local resource reference is invalid.');
    const extension = requiredText(value.extension, 'Resource extension', 12).toLowerCase();
    const fileName = requiredText(value.fileName, 'Resource file name', 255);
    if (
      !RESOURCE_EXTENSIONS.has(extension) ||
      !fileName.toLowerCase().endsWith(extension) ||
      fileName.includes('/') ||
      fileName.includes('\\') ||
      Array.from(fileName).some(character => character.charCodeAt(0) < 32)
    )
      throw new Error('A local resource file reference is invalid.');
    if (!RESOURCE_ID.test(value.id || '')) throw new Error('A local resource identifier is invalid.');
    const size = Number(value.size);
    if (!Number.isSafeInteger(size) || size < 0 || size > MAX_RESOURCE_BYTES) throw new Error('A local resource size is invalid.');
    const links = value.projectIds ?? [];
    if (!Array.isArray(links) || links.some(link => typeof link !== 'string' || !projectIds.has(link)))
      throw new Error('A resource contains an invalid project link.');
    return {
      id: value.id,
      title: requiredText(value.title, 'Resource title', 180),
      fileName,
      extension,
      size,
      modifiedAt: text(value.modifiedAt ?? '', 'Resource modified date', 40, false),
      category: text(value.category ?? '', 'Resource category', 100, false),
      description: text(value.description ?? '', 'Resource description', 2000, false),
      projectIds: [...new Set(links)],
      createdAt: text(value.createdAt ?? '', 'Resource creation date', 40, false),
      updatedAt: text(value.updatedAt ?? '', 'Resource update date', 40, false)
    };
  }
  function cleanRows(value) {
    const width = Array.isArray(value) && Array.isArray(value[0]) ? value[0].length : 0;
    if (!width || width > 50 || value.length > 500 || value.some(row => !Array.isArray(row) || row.length !== width))
      throw new Error('A page contains an invalid table.');
    return value.map(row => row.map(cell => text(cell, 'Table cell', 1000, false)));
  }
  function cleanPicture(value) {
    if (!isObject(value)) throw new Error('A page contains an invalid picture.');
    const width = value.width ?? 100;
    if (![25, 50, 75, 100].includes(width)) throw new Error('A picture has an unsupported size.');
    if (value.data !== undefined && (typeof value.data !== 'string' || !PICTURE.test(value.data))) throw new Error('A page contains an invalid picture.');
    return { id: id(value.id, 'Picture identifier'), name: requiredText(value.name, 'Picture name', 255), width, ...(value.data ? { data: value.data } : {}) };
  }
  // A holder that is gone, or a circle of pages, must not hide a page. Those pages go back to the top.
  function cleanHolders(pages) {
    const byId = new Map(pages.map(page => [page.id, page]));
    for (const page of pages) {
      const seen = new Set([page.id]);
      let holder = page.parentId;
      while (holder && byId.has(holder) && !seen.has(holder)) {
        seen.add(holder);
        holder = byId.get(holder).parentId;
      }
      if (holder) delete page.parentId;
    }
  }
  function cleanPage(value) {
    if (!isObject(value)) throw new Error('A workspace page is invalid.');
    const blocks = recordArray(value.blocks, 'Page block', MAX_BLOCKS_PER_PAGE).map(block => {
      if (!isObject(block) || !BLOCK_TYPES.has(block.type)) throw new Error('A page contains an unsupported content block.');
      const itemValues = recordArray(block.items, 'Checklist item', 500);
      return {
        ...(block.type === 'table' ? { rows: cleanRows(block.rows), ...extras.tableMore(block.rows[0].length, block) } : {}),
        ...(block.shareId ? { shareId: id(block.shareId, 'Shared piece identifier') } : {}),
        ...(block.type === 'picture' ? { picture: cleanPicture(block.picture) } : {}),
        ...(parts.TYPES.includes(block.type) ? { data: parts.clean(block.type, block.data) } : {}),
        ...(block.type === 'heading' && block.folded === true ? { folded: true } : {}),
        ...(block.comments ? { comments: parts.cleanComments(block.comments) } : {}),
        id: id(block.id, 'Block identifier'),
        type: block.type,
        content: text(block.content ?? '', 'Block content', 10000, false),
        items:
          block.type === 'checklist'
            ? itemValues.map(item => {
                if (!isObject(item)) throw new Error('A checklist item is invalid.');
                return { id: id(item.id, 'Checklist item identifier'), text: requiredText(item.text, 'Checklist item', 500), checked: item.checked === true };
              })
            : []
      };
    });
    ensureUnique(blocks, 'A page block collection');
    for (const block of blocks) ensureUnique(block.items, 'A checklist');
    const result = {
      id: id(value.id, 'Page identifier'),
      title: requiredText(value.title, 'Page title', 180),
      blocks,
      createdAt: text(value.createdAt ?? '', 'Page creation date', 40, false),
      updatedAt: text(value.updatedAt ?? '', 'Page update date', 40, false)
    };
    if (value.kind !== undefined) {
      if (!PAGE_KINDS.has(value.kind)) throw new Error('A workspace page has an unsupported page type.');
      result.kind = value.kind;
    }
    Object.assign(result, extras.cleanLooks(value));
    if (result.cover?.picture) result.cover.picture = cleanPicture(result.cover.picture);
    if (value.parentId) result.parentId = id(value.parentId, 'Page holder');
    if (value.fontFamily !== undefined) result.fontFamily = text(value.fontFamily, 'Page font family', 100, false);
    if (value.fontSize !== undefined && value.fontSize !== null) {
      if (!Number.isFinite(value.fontSize) || value.fontSize < 6 || value.fontSize > 96) throw new Error('A workspace page has an unsupported text size.');
      result.fontSize = value.fontSize;
    }
    if (value.template !== undefined) {
      if (!PAGE_TEMPLATES.has(value.template)) throw new Error('A workspace page has an unsupported template.');
      result.template = value.template;
    }
    return result;
  }
  function cleanWorkspace(value) {
    if (!isObject(value)) throw new Error('A workspace record is invalid.');
    const type = value.type === undefined ? 'personal' : value.type;
    if (!['personal', 'business'].includes(type)) throw new Error('A workspace has an unsupported type.');
    const pages = recordArray(value.pages, 'Workspace page', MAX_PAGES).map(cleanPage);
    if (!pages.length) throw new Error('A workspace must contain at least one page.');
    ensureUnique(pages, 'A workspace page collection');
    cleanHolders(pages);
    const people = recordArray(value.people, 'People', 1000).map(name => requiredText(name, 'Name', 120));
    const projects = recordArray(value.projects, 'Project').map(cleanProject);
    const projectIds = ensureUnique(projects, 'A project collection');
    const clients = recordArray(value.clients, 'Client').map(client => cleanClient(client, projectIds));
    ensureUnique(clients, 'A client collection');
    const meetings = recordArray(value.meetings, 'Meeting').map(cleanMeeting);
    ensureUnique(meetings, 'A meeting collection');
    const operations = recordArray(value.operations, 'Operation').map(cleanOperation);
    ensureUnique(operations, 'An operation collection');
    const goals = recordArray(value.goals, 'Goal').map(cleanGoal);
    ensureUnique(goals, 'A goal collection');
    const resources = recordArray(value.resources, 'Resource').map(resource => cleanResource(resource, projectIds));
    ensureUnique(resources, 'A resource collection');
    if (type === 'personal' && (projects.length || clients.length || meetings.length || operations.length || goals.length || resources.length))
      throw new Error('Personal workspaces cannot contain Business records.');
    return {
      id: id(value.id, 'Workspace identifier'),
      name: requiredText(value.name, 'Workspace name', 120),
      type,
      description: text(value.description ?? '', 'Workspace description', 4000, false),
      pages,
      ...(people.length ? { people } : {}),
      projects,
      clients,
      meetings,
      operations,
      goals,
      resources,
      createdAt: text(value.createdAt ?? '', 'Workspace creation date', 40, false),
      updatedAt: text(value.updatedAt ?? '', 'Workspace update date', 40, false)
    };
  }
  function sanitizeWorkspaces(value) {
    if (!Array.isArray(value) || value.length < 1 || value.length > MAX_WORKSPACES) throw new Error('The backup must contain between 1 and 500 workspaces.');
    const workspaces = value.map(cleanWorkspace);
    ensureUnique(workspaces, 'The workspace collection');
    return workspaces;
  }
  function byteLength(value) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(value).byteLength;
    return value.length * 2;
  }
  function createWorkspaceBackup(workspaces, options = {}) {
    const safeWorkspaces = sanitizeWorkspaces(workspaces);
    const createdAt = options.createdAt ? new Date(options.createdAt) : new Date();
    if (Number.isNaN(createdAt.getTime())) throw new Error('The backup creation date is invalid.');
    const payload = { format: FORMAT, version: VERSION, createdAt: createdAt.toISOString(), workspaces: safeWorkspaces };
    const serialized = `${JSON.stringify(payload, null, 2)}\n`;
    if (byteLength(serialized) > MAX_BACKUP_BYTES) throw new Error('The Workspace backup exceeds the 200 MB limit.');
    return serialized;
  }
  function parseWorkspaceBackup(serialized) {
    if (typeof serialized !== 'string' || byteLength(serialized) > MAX_BACKUP_BYTES)
      throw new Error('The Workspace backup is missing or exceeds the 200 MB limit.');
    let payload;
    try {
      payload = JSON.parse(serialized);
    } catch {
      throw new Error('This file is not a valid Brightdesk Workspace backup.');
    }
    if (!isObject(payload) || payload.format !== FORMAT) throw new Error('This is not a Brightdesk Workspace backup.');
    if (payload.version !== VERSION) throw new Error('This Workspace backup version is not supported by this version of Brightdesk.');
    const createdAt = requiredText(payload.createdAt, 'Backup creation date', 40);
    if (Number.isNaN(Date.parse(createdAt))) throw new Error('The Workspace backup creation date is invalid.');
    return { format: FORMAT, version: VERSION, createdAt, workspaces: sanitizeWorkspaces(payload.workspaces) };
  }
  function newId() {
    if (typeof globalThis.crypto?.randomUUID !== 'function') throw new Error('Secure identifier generation is not available.');
    return globalThis.crypto.randomUUID();
  }
  function uniqueWorkspaceName(name, type, taken) {
    const key = candidate => `${type}:${candidate.toLowerCase()}`;
    const restored = `${name} (Restored)`;
    if (!taken.has(key(restored))) {
      taken.add(key(restored));
      return restored;
    }
    let suffix = 2;
    while (taken.has(key(`${restored} ${suffix}`))) suffix++;
    const result = `${restored} ${suffix}`;
    taken.add(key(result));
    return result;
  }
  function restoreAsCopies(existingWorkspaces, importedWorkspaces) {
    const current = sanitizeWorkspaces(existingWorkspaces);
    const imported = Array.isArray(importedWorkspaces) ? importedWorkspaces : importedWorkspaces?.workspaces;
    const additions = sanitizeWorkspaces(imported);
    const takenNames = new Set(current.map(workspace => `${workspace.type}:${workspace.name.toLowerCase()}`));
    const restored = additions.map(source => {
      const projectIds = new Map(source.projects.map(project => [project.id, newId()]));
      const pageIds = new Map(source.pages.map(page => [page.id, newId()]));
      return {
        ...source,
        id: newId(),
        name: uniqueWorkspaceName(source.name, source.type, takenNames),
        pages: source.pages.map(page => ({
          ...page,
          id: pageIds.get(page.id),
          ...(page.parentId ? { parentId: pageIds.get(page.parentId) } : {}),
          blocks: page.blocks.map(block => ({
            ...block,
            id: newId(),
            items: block.items.map(item => ({ ...item, id: newId() }))
          }))
        })),
        projects: source.projects.map(project => ({ ...project, id: projectIds.get(project.id) })),
        clients: source.clients.map(client => ({ ...client, id: newId(), projectIds: client.projectIds.map(projectId => projectIds.get(projectId)) })),
        meetings: source.meetings.map(record => ({ ...record, id: newId() })),
        operations: source.operations.map(record => ({ ...record, id: newId() })),
        goals: source.goals.map(record => ({ ...record, id: newId() })),
        resources: source.resources.map(record => ({ ...record, projectIds: record.projectIds.map(projectId => projectIds.get(projectId)) }))
      };
    });
    return [...current, ...restored];
  }
  return { FORMAT, VERSION, MAX_BACKUP_BYTES, createWorkspaceBackup, parseWorkspaceBackup, sanitizeWorkspaces, restoreAsCopies };
});
