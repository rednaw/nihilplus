import { error } from '@sveltejs/kit';
import { experimentPages, getExperimentBySlug } from '#lib/server/content.ts';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () =>
  experimentPages.map((exp) => ({ slug: exp.slug }));

export const load: PageServerLoad = ({ params }) => {
  const experiment = getExperimentBySlug(params.slug);
  if (!experiment) {
    error(404, `Experiment not found: ${params.slug}`);
  }
  return { experiment };
};
