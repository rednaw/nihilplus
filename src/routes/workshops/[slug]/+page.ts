import { error } from '@sveltejs/kit';
import { allWorkshops, getWorkshopBySlug } from '#lib/content.ts';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () =>
  allWorkshops.map((workshop) => ({ slug: workshop.slug }));

export const load: PageLoad = ({ params }) => {
  const workshop = getWorkshopBySlug(params.slug);
  if (!workshop) {
    error(404, `Workshop not found: ${params.slug}`);
  }
  return { workshop };
};
