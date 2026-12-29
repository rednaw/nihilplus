import { parseBibtexWithDiagnostics } from '../lib/bibtex.ts';
import { renderInlineMarkdown, renderMarkdown, renderMathInText } from '../lib/markdown.ts';
import { validatePapersBib } from './validate-papers.ts';

type FieldErrors = Record<string, string>;

function asText(value: unknown): string {
  return typeof value === 'string' ? value : '';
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

/** Field errors from the site renderer, or `undefined` when every compiled field renders. */
export function validateRenderedContent(
  collection: string,
  file: string | undefined,
  data: Record<string, unknown>
): FieldErrors | undefined {
  const errors: FieldErrors = {};

  if (collection === 'news' || collection === 'seminars' || collection === 'workshops') {
    addError(errors, 'title', renderError(renderInlineMarkdown, asText(data.title)));
  }
  if (collection === 'workshops') {
    addError(errors, 'heading', renderError(renderInlineMarkdown, asText(data.heading)));
  }
  if (collection === 'experiments') {
    addError(errors, 'name', renderError(renderInlineMarkdown, asText(data.name)));
    addError(errors, 'page_title', renderError(renderInlineMarkdown, asText(data.page_title)));
    addError(errors, 'summary', renderError(renderMarkdown, asText(data.summary)));
  }
  if (collection === 'pages') {
    addError(errors, 'heading', renderError(renderInlineMarkdown, asText(data.heading)));
    addError(errors, 'subtitle', renderError(renderInlineMarkdown, asText(data.subtitle)));
  }
  if (collection === 'seminars' || collection === 'workshops') {
    addError(errors, 'location', renderError(renderInlineMarkdown, asText(data.location)));
    if (Array.isArray(data.days)) {
      data.days.forEach((day, dayIndex) => {
        if (!day || typeof day !== 'object') return;
        const item = day as { heading?: unknown; rows?: unknown };
        addError(
          errors,
          `days.${dayIndex}.heading`,
          renderError(renderInlineMarkdown, asText(item.heading))
        );
        if (!Array.isArray(item.rows)) return;
        item.rows.forEach((row, rowIndex) => {
          if (!row || typeof row !== 'object') return;
          addError(
            errors,
            `days.${dayIndex}.rows.${rowIndex}.title`,
            renderError(renderInlineMarkdown, asText((row as { title?: unknown }).title))
          );
        });
      });
    }
  }
  if (collection === 'workshops') {
    addError(
      errors,
      'registration_note',
      renderError(renderInlineMarkdown, asText(data.registration_note))
    );
  }
  if (collection === 'experiments' && Array.isArray(data.embeds)) {
    data.embeds.forEach((embed, index) => {
      if (!embed || typeof embed !== 'object') return;
      addError(
        errors,
        `embeds.${index}.title`,
        renderError(renderInlineMarkdown, asText((embed as { title?: unknown }).title))
      );
    });
  }
  if (collection !== 'publications') {
    addError(errors, 'body', renderError(renderMarkdown, asText(data.body)));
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

/** BibTeX parse errors, then title/abstract renderer errors, for the CMS papers file. */
export function validatePapersFile(data: { body?: unknown }): { body: string } | undefined {
  const parseErrors = validatePapersBib(data);
  if (parseErrors) return parseErrors;

  const { entries } = parseBibtexWithDiagnostics(papersSource(data.body));
  const messages: string[] = [];
  for (const entry of entries) {
    const titleError = renderError(renderMathInText, entry.title);
    if (titleError) messages.push(`[${entry.key}] title: ${titleError}`);
    const abstractError = renderError(renderMarkdown, entry.abstract);
    if (abstractError) messages.push(`[${entry.key}] abstract: ${abstractError}`);
  }
  return messages.length > 0 ? { body: messages.join('\n') } : undefined;
}
