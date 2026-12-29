import { allSeminars, seminarPage } from '#lib/content.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
  allSeminars,
  seminarPage,
  builtAt: Date.now()
});
