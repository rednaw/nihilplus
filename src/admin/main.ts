import CMS from '@sveltia/cms';
import { validatePapersFile, validateRenderedContent } from './validate-content.ts';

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
