import { error } from '@sveltejs/kit';
import { getSeminarBySlug, seminarPages } from '#lib/content.ts';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () =>
  seminarPages.map((seminar) => ({ slug: seminar.slug }));

export const load: PageServerLoad = ({ params }) => {
  const seminar = getSeminarBySlug(params.slug);
  if (!seminar) {
    error(404, `Seminar not found: ${params.slug}`);
  }
  return { seminar, builtAt: Date.now() };
};
