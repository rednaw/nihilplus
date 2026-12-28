import { error } from '@sveltejs/kit';
import { allWorkshops, getWorkshopBySlug, workshopIsPast } from '#lib/content.ts';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () =>
  allWorkshops.map((workshop) => ({ slug: workshop.slug }));

export const load: PageServerLoad = ({ params }) => {
  const workshop = getWorkshopBySlug(params.slug);
  if (!workshop) {
    error(404, `Workshop not found: ${params.slug}`);
  }
  return { workshop, past: workshopIsPast(workshop.date) };
};
