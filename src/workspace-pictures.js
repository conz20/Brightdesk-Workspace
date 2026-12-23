// Pictures on a page: choosing, pasting, showing and putting them in a backup. They stay on this computer.
window.BrightdeskWorkspacePictures = (() => {
  'use strict';

  const TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];
  const MEGABYTE = 1024 * 1024;
  const MOST = 25 * MEGABYTE;
  const KEEP_AS_IT_IS = 1.5 * MEGABYTE;
  const LONGEST = 2000;
  const files = () => window.BrightdeskWorkspaceFiles;
  // What each picture looks like, once it has been read, so printing does not have to wait.
  const ready = new Map();

  const toUrl = file =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  async function urlOf(id) {
    if (ready.has(id)) return ready.get(id);
    const file = await files().read(id);
    if (!file) return '';
    const url = await toUrl(file);
    ready.set(id, url);
    return url;
  }

  // Large photographs are made smaller, so pages open quickly and a backup can hold them.
  async function fit(file) {
    if (!TYPES.includes(file.type)) throw new Error('Choose a PNG, JPEG, GIF or WebP picture');
    if (file.size > MOST) throw new Error(`${file.name} is larger than 25 MB`);
    const picture = await createImageBitmap(file).catch(() => {
      throw new Error(`${file.name} could not be opened as a picture`);
    });
    const by = Math.min(1, LONGEST / Math.max(picture.width, picture.height));
    // Making a moving picture smaller would stop it moving.
    if (file.type === 'image/gif' || (by === 1 && file.size <= KEEP_AS_IT_IS)) return file;
    const canvas = new OffscreenCanvas(Math.round(picture.width * by), Math.round(picture.height * by));
    canvas.getContext('2d').drawImage(picture, 0, 0, canvas.width, canvas.height);
    const blob = await canvas.convertToBlob({
      type: 'image/webp',
      quality: 0.88
    });
    return new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.webp`, {
      type: blob.type
    });
  }
  async function keep(file) {
    const { id, name } = await files().keep(await fit(file));
    await urlOf(id);
    return { id, name };
  }
  const among = list => [...(list || [])].filter(file => TYPES.includes(file.type));

  function choose(use) {
    const box = Object.assign(document.createElement('input'), {
      type: 'file',
      multiple: true,
      accept: TYPES.join(',')
    });
    box.addEventListener('change', () => use([...box.files]));
    box.click();
  }

  function draw(block, change) {
    const { id, name, width } = block.picture;
    const make = (tag, properties) => Object.assign(document.createElement(tag), properties);
    const figure = make('figure', { className: 'workspace-picture' });
    const image = make('img', { alt: block.content || name });
    image.style.width = `${width}%`;
    const caption = make('input', {
      type: 'text',
      value: block.content,
      maxLength: 500,
      placeholder: 'Write a caption'
    });
    caption.setAttribute('aria-label', 'Picture caption');
    caption.addEventListener('change', () => change({ content: caption.value }));
    const sizes = make('select', { title: 'Picture size' });
    sizes.setAttribute('aria-label', 'Picture size');
    for (const [value, text] of [
      [25, 'Small'],
      [50, 'Medium'],
      [75, 'Large'],
      [100, 'Full width']
    ])
      sizes.append(new Option(text, value, false, value === width));
    sizes.addEventListener('change', () => change({ width: Number(sizes.value) }));
    const row = make('div', {});
    row.append(caption, sizes);
    figure.append(image, row);
    const missing = () => image.replaceWith(make('p', { textContent: `${name} is no longer on this device.` }));
    if (ready.has(id)) image.src = ready.get(id);
    else
      urlOf(id)
        .then(url => (url ? (image.src = url) : missing()))
        .catch(missing);
    return figure;
  }

  const everyPicture = workspaces =>
    workspaces.flatMap(workspace => workspace.pages.flatMap(page => [page.cover, ...page.blocks].filter(block => block?.picture)));
  // A copy of the workspaces with the pictures inside, for a backup file.
  async function withData(workspaces) {
    const copy = structuredClone(workspaces);
    for (const { picture } of everyPicture(copy)) {
      const data = await urlOf(picture.id);
      if (data) picture.data = data;
    }
    return copy;
  }
  // Takes the pictures out of a restored backup and keeps them here under new names of their own.
  async function takeIn(workspaces) {
    // A picture that is on several pages is kept once.
    const taken = new Map();
    for (const block of everyPicture(workspaces)) {
      const { data, ...picture } = block.picture;
      if (data && taken.has(picture.id)) picture.id = taken.get(picture.id);
      else if (data) {
        const [head, body] = data.split(',');
        const bytes = Uint8Array.from(atob(body), sign => sign.charCodeAt(0));
        const kept = await files().keep(
          new File([bytes], picture.name, {
            type: head.slice(5, head.indexOf(';'))
          })
        );
        ready.set(kept.id, data);
        taken.set(picture.id, kept.id);
        picture.id = kept.id;
      }
      block.picture = picture;
    }
  }

  return Object.freeze({
    among,
    choose,
    draw,
    keep,
    takeIn,
    withData,
    url: urlOf,
    shown: id => ready.get(id) || '',
    // A picture that cannot be read leaves its place empty, and the rest still prints.
    load: ids => Promise.allSettled(ids.map(urlOf))
  });
})();
