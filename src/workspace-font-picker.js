(function attachBrightdeskWorkspaceFontPicker(root) {
  'use strict';

  const required = ['BrightdeskFontPicker', 'BrightdeskTypePreview', 'BrightdeskFontsCatalogue'];
  for (const name of required) {
    if (!root[name]) throw new Error('Brightdesk Workspace font foundation was not loaded: ' + name);
  }

  const APTOS_FONT_FAMILIES = Object.freeze([
    'Aptos',
    'Aptos Display',
    'Aptos Mono',
    'Aptos Narrow',
    'Aptos Serif'
  ]);
  const installedPackageIds = Object.freeze([
    'inter',
    'roboto',
    'opensans',
    'ibmplexsans',
    'playfairdisplay',
    'archivo',
    'geist-mono',
    'carter-one'
  ]);

  const base = root.BrightdeskTypePreview.createFontCatalogueCollection({
    catalogue: root.BrightdeskFontsCatalogue.catalogue,
    details: root.BrightdeskFontsCatalogue.details,
    installedPackageIds
  });

  const publisherEntries = APTOS_FONT_FAMILIES.map(familyName => ({
    familyName,
    category: 'System Fonts',
    collections: ['Microsoft Compatibility', 'System Fonts'],
    availability: 'publisher-source-required',
    publisherName: 'Microsoft',
    publisherSourceId: 'microsoft-aptos',
    faces: []
  }));

  const collection = {
    ...base,
    families: root.BrightdeskFontPicker.normalizeFontFamilies({
      ...base,
      families: [...base.families, ...publisherEntries]
    })
  };

  root.BrightdeskWorkspaceFontPicker = Object.freeze({
    collection,
    create(options = {}) {
      return root.BrightdeskFontPicker.createFontPicker({
        document: options.document || root.document,
        collection,
        initialValue: options.initialValue || {},
        onOpenSource: options.onOpenSource,
        connectionMode: options.connectionMode === 'offline' ? 'offline' : 'online'
      });
    }
  });
})(typeof window === 'object' ? window : globalThis);
