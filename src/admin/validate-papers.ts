import { parseBibtexWithDiagnostics } from '../lib/bibtex.ts';

function papersSource(body: unknown): string {
  if (typeof body === 'string') return body;
  if (body && typeof body === 'object' && 'code' in body && typeof body.code === 'string') {
    return body.code;
  }
  return '';
}

/** Field errors for the CMS `papers.bib` body, or `undefined` when the parser is clean. */
export function validatePapersBib(data: { body?: unknown }): { body: string } | undefined {
  const { diagnostics } = parseBibtexWithDiagnostics(papersSource(data.body));
  if (diagnostics.length === 0) return undefined;
  return {
    body: diagnostics
      .map((d) => `${d.line}${d.key ? ` [${d.key}]` : ''}: ${d.message}`)
      .join('\n')
  };
}
