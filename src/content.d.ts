declare module '*.md' {
  import type { CompiledMarkdownDocument } from '#lib/frontmatter.ts';
  const doc: CompiledMarkdownDocument;
  export default doc;
}

declare module '*.bib' {
  import type { PublicationEntry } from '#lib/bibtex.ts';
  const entries: PublicationEntry[];
  export default entries;
}
