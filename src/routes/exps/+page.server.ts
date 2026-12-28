import { allExperiments, experimentsPage } from '#lib/content.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ allExperiments, experimentsPage });
