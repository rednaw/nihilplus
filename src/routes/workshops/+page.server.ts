import { allWorkshops, workshopsPage } from '#lib/content.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
  allWorkshops,
  workshopsPage,
  builtAt: Date.now()
});
