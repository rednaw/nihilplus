import { homePage, latestNews } from '#lib/content.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ homePage, latestNews });
