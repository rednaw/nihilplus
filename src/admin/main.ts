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

table {
  width: 100%;
  border-collapse: collapse;
  margin: 1rem 0 1.5rem;
}

th,
td {
  padding: 0.6rem 0.75rem;
  vertical-align: top;
  text-align: left;
  border-bottom: 1px solid rgba(0, 0, 0, 0.15);
}

thead th {
  background-color: rgba(0, 0, 0, 0.05);
  border-bottom: 2px solid rgba(0, 0, 0, 0.25);
  font-weight: 600;
}

iframe {
  width: 100%;
  max-width: 100%;
  border: 0;
  display: block;
  margin: 1rem 0;
}

details {
  margin: 1rem 0;
  padding: 0.75rem 1rem;
  background-color: rgba(0, 0, 0, 0.03);
  border: 1px solid rgba(0, 0, 0, 0.15);
  border-radius: 0.25rem;
}

details > summary {
  cursor: pointer;
  font-weight: 600;
}

blockquote {
  margin: 1rem 0;
  padding: 0.25rem 0 0.25rem 1rem;
  border-left: 3px solid rgba(0, 0, 0, 0.25);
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
