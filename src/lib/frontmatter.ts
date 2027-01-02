import { parse as parseYaml } from 'yaml';

export interface MarkdownDocument {
  data: Record<string, unknown>;
  body: string;
}

export interface CompiledMarkdownDocument {
  data: Record<string, unknown>;
  bodyHtml: string;
  titleHtml: string;
  headingHtml: string;
  nameHtml: string;
  subtitleHtml: string;
  descriptionHeadingHtml: string;
  newsHeadingHtml: string;
  locationHtml: string;
  summaryHtml: string;
  columnsHtml: string[];
  fundingHtml: string;
}

const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n([\s\S]*))?$/;
const EMPTY_FRONTMATTER_RE = /^---\r?\n---(?:\r?\n([\s\S]*))?$/;

/** Parse Jekyll-style `---` YAML frontmatter and Markdown body from a file. */
export function parseFrontmatter(source: string, filePath = '<markdown>'): MarkdownDocument {
  const clean = source.replace(/^\uFEFF/, '');

  if (!/^---(?:\r?\n|$)/.test(clean)) {
    return { data: {}, body: clean.trim() };
  }

  const emptyMatch = clean.match(EMPTY_FRONTMATTER_RE);
  if (emptyMatch) {
    return { data: {}, body: (emptyMatch[1] ?? '').trim() };
  }

  const match = clean.match(FRONTMATTER_RE);
  if (!match) {
    throw new Error(`${filePath}: unclosed frontmatter delimiter "---"`);
  }

  const [, rawFm, rawBody = ''] = match;
  let parsed: unknown;
  try {
    parsed = parseYaml(rawFm);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`${filePath}: invalid frontmatter YAML — ${message}`);
  }

  if (parsed === null || parsed === undefined) {
    return { data: {}, body: rawBody.trim() };
  }

  if (typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`${filePath}: frontmatter must be a key-value mapping`);
  }

  return {
    data: parsed as Record<string, unknown>,
    body: rawBody.trim()
  };
}
