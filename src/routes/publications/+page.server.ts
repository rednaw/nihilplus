import { publicationsByYear, publicationsPage } from '#lib/content.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ publicationsByYear, publicationsPage });
