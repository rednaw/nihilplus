import { allNews, newsPage } from '#lib/content.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ allNews, newsPage });
