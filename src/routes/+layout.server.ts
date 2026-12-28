import { allWorkshops } from '#lib/content.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = () => ({
  workshops: allWorkshops.map(({ slug, navLabel }) => ({ slug, navLabel }))
});
