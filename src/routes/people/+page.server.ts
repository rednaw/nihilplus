import { renderInlineMarkdown } from '#lib/markdown.ts';
import { allPeople, peoplePage } from '#lib/server/content.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
  allPeople,
  peoplePage,
  emptysetHtml: renderInlineMarkdown('$\\emptyset$')
});
