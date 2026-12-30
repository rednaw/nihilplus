import CMS from '@sveltia/cms';
import siteCss from '../lib/styles/global.css?raw';
import { validatePapersFile, validateRenderedContent } from './validate-content.ts';

const PREVIEW_CSS = `${siteCss}

body {
  padding: 1.5rem 2rem;
}

img {
  max-width: min(100%, 480px);
  height: auto;
}
`;

CMS.registerPreviewStyle(PREVIEW_CSS, { raw: true });

for (const collection of ['news', 'seminars', 'experiments', 'workshops', 'people', 'pages']) {
  CMS.registerValidator({
    collection,
    validate: ({ data, collection, file }) => validateRenderedContent(collection, file, data)
  });
}

CMS.registerValidator({
  collection: 'publications',
  file: 'papers',
  validate: ({ data }) => validatePapersFile(data)
});

CMS.init();
