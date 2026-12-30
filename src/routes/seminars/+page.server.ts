import { allSeminars, seminarPage, trimPastSeminarForList } from '#lib/server/content.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
  const builtAt = Date.now();
  return {
    allSeminars: allSeminars.map((seminar) => trimPastSeminarForList(seminar, builtAt)),
    seminarPage,
    builtAt
  };
};
