import { parseBibtexWithDiagnostics } from '../lib/bibtex.ts';
import { parseDateValue } from '../lib/dates.ts';
import { renderInlineMarkdown, renderMarkdown, renderMathInText } from '../lib/markdown.ts';
import type { PersonRole } from '../lib/person.ts';

type FieldErrors = Record<string, string>;

const PERSON_ROLES: PersonRole[] = ['pi', 'phd', 'postdoc', 'project-assistant', 'collaborator'];
const DATED_COLLECTIONS = new Set(['news', 'seminars', 'events']);

function asText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function asLabel(value: unknown): string {
  if (value === undefined || value === null || value === '') return '(missing)';
  if (value instanceof Date) return value.toISOString();
  return String(value).trim() || '(missing)';
}

function renderError(render: (source: string) => string, source: string): string | undefined {
  if (!source) return undefined;
  try {
    render(source);
    return undefined;
  } catch (err) {
    return err instanceof Error ? err.message : String(err);
  }
}

function addError(errors: FieldErrors, path: string, message: string | undefined) {
  if (message) errors[path] = message;
}

function papersSource(body: unknown): string {
  if (typeof body === 'string') return body;
  if (body && typeof body === 'object' && 'code' in body && typeof body.code === 'string') {
    return body.code;
  }
  return '';
}

function dateError(value: unknown, required: boolean): string | undefined {
  if (value === undefined || value === null || value === '') {
    return required ? 'Date is required.' : undefined;
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? `Invalid date "${value.toISOString()}".` : undefined;
  }
  const parsed = parseDateValue(value);
  return parsed.year ? undefined : `Invalid date "${asLabel(value)}". Expected YYYY-MM-DD or YYYY-MM-DD HH:MM.`;
}

function roleError(value: unknown): string | undefined {
  const role = asLabel(value).toLowerCase();
  if (PERSON_ROLES.includes(role as PersonRole)) return undefined;
  return `Unknown role "${asLabel(value)}". Expected pi, phd, postdoc, project-assistant, or collaborator.`;
}

function formatDiagnostics(
  diagnostics: Array<{ line: number; key?: string; message: string }>
): string {
  return diagnostics
    .map((d) => `${d.line}${d.key ? ` [${d.key}]` : ''}: ${d.message}`)
    .join('\n');
}

/** Field errors from the site renderer, dates, and enums, or `undefined` when every compiled field is valid. */
export function validateRenderedContent(
  collection: string,
  file: string | undefined,
  data: Record<string, unknown>
): FieldErrors | undefined {
  const errors: FieldErrors = {};

  if (DATED_COLLECTIONS.has(collection)) {
    addError(errors, 'date', dateError(data.date, true));
  }
  if (collection === 'news' || collection === 'events') {
    addError(errors, 'end', dateError(data.end, false));
  }
  if (collection === 'people') {
    addError(errors, 'role', roleError(data.role));
  }

  if (collection === 'news' || collection === 'seminars' || collection === 'events') {
    addError(errors, 'title', renderError(renderInlineMarkdown, asText(data.title)));
  }
  if (collection === 'pages') {
    addError(errors, 'heading', renderError(renderInlineMarkdown, asText(data.heading)));
    addError(errors, 'subtitle', renderError(renderInlineMarkdown, asText(data.subtitle)));
  }
  if (collection === 'pages' && file === 'home') {
    addError(
      errors,
      'description_heading',
      renderError(renderInlineMarkdown, asText(data.description_heading))
    );
    addError(errors, 'news_heading', renderError(renderInlineMarkdown, asText(data.news_heading)));
  }
  if (collection === 'seminars' || collection === 'events') {
    addError(errors, 'location', renderError(renderInlineMarkdown, asText(data.location)));
  }
  if (collection !== 'publications') {
    addError(errors, 'body', renderError(renderMarkdown, asText(data.body)));
  }
  if (collection === 'pages' && file === 'footer') {
    addError(errors, 'funding', renderError(renderMarkdown, asText(data.funding)));
  }
  if (collection === 'pages' && file === 'contact' && Array.isArray(data.columns)) {
    data.columns.forEach((column, index) => {
      const content =
        typeof column === 'string'
          ? column
          : column && typeof column === 'object' && 'content' in column
            ? asText((column as { content?: unknown }).content)
            : '';
      addError(errors, `columns.${index}.content`, renderError(renderMarkdown, content));
    });
  }

  return Object.keys(errors).length > 0 ? errors : undefined;
}

/** BibTeX parse errors, required title/authors/year, then title/abstract renderer errors. */
export function validatePapersFile(data: { body?: unknown }): { body: string } | undefined {
  const { entries, diagnostics } = parseBibtexWithDiagnostics(papersSource(data.body));
  if (diagnostics.length > 0) return { body: formatDiagnostics(diagnostics) };

  const messages: string[] = [];
  for (const entry of entries) {
    if (!entry.title) messages.push(`[${entry.key}] missing title`);
    if (entry.authors.length === 0) messages.push(`[${entry.key}] missing authors`);
    if (entry.year == null) messages.push(`[${entry.key}] missing year`);
    const titleError = renderError(renderMathInText, entry.title);
    if (titleError) messages.push(`[${entry.key}] title: ${titleError}`);
    const abstractError = renderError(renderMarkdown, entry.abstract);
    if (abstractError) messages.push(`[${entry.key}] abstract: ${abstractError}`);
  }
  return messages.length > 0 ? { body: messages.join('\n') } : undefined;
}
