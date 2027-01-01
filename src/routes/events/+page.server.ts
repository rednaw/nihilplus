import { allEvents, eventsPage } from '#lib/server/content.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
  allEvents,
  eventsPage,
  builtAt: Date.now()
});
