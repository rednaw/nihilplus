import CMS from '@sveltia/cms';
import { validatePapersBib } from './validate-papers.ts';

CMS.registerValidator({
  collection: 'publications',
  file: 'papers',
  validate: ({ data }) => validatePapersBib(data)
});

CMS.init();
