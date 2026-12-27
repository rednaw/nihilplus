declare module '*.yml' {
  const data: unknown;
  export default data;
}

declare module '*.bib' {
  import type { BibEntry } from '#lib/bibtex.ts';
  const entries: BibEntry[];
  export default entries;
}
