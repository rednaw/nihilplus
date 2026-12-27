declare module '*.md' {
  import type { MarkdownDocument } from '#lib/frontmatter.ts';
  const doc: MarkdownDocument;
  export default doc;
}

declare module '*.bib' {
  import type { BibEntry } from '#lib/bibtex.ts';
  const entries: BibEntry[];
  export default entries;
}
