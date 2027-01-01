import { error } from '@sveltejs/kit';
import { getEventBySlug, eventPages } from '#lib/server/content.ts';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () =>
  eventPages.map((event) => ({ slug: event.slug }));

export const load: PageServerLoad = ({ params }) => {
  const event = getEventBySlug(params.slug);
  if (!event) {
    error(404, `Event not found: ${params.slug}`);
  }
  return { event };
};
