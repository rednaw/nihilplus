import { error } from '@sveltejs/kit';
import { eventIsPast, getWorkshopBySlug, workshopPages } from '#lib/content.ts';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () =>
  workshopPages.map((workshop) => ({ slug: workshop.slug }));

export const load: PageServerLoad = ({ params }) => {
  const workshop = getWorkshopBySlug(params.slug);
  if (!workshop) {
    error(404, `Workshop not found: ${params.slug}`);
  }
  return { workshop, past: eventIsPast(workshop.date, workshop.end) };
};
