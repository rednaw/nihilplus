import { error } from '@sveltejs/kit';
import {
  getSeminarBySlug,
  seminarPages,
  trimPastSeminarForDetail
} from '#lib/server/content.ts';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () =>
  seminarPages.map((seminar) => ({ slug: seminar.slug }));

export const load: PageServerLoad = ({ params }) => {
  const seminar = getSeminarBySlug(params.slug);
  if (!seminar) {
    error(404, `Seminar not found: ${params.slug}`);
  }
  const builtAt = Date.now();
  return {
    seminar: trimPastSeminarForDetail(seminar, builtAt),
    builtAt
  };
};
