import { Marked } from 'marked';
import { SITE_BASE } from './site-config.ts';

const md = new Marked({
  gfm: true,
  breaks: false
});

/**
 * Render trusted local YAML markdown to HTML and rewrite relative `assets/...`
 * URLs (both Markdown links and inline HTML `<img>` tags) to respect SITE_BASE.
 */
export function renderMarkdown(source: string | null | undefined, base = SITE_BASE): string {
  if (!source || !source.trim()) return '';

  // Normalize trailing backslash hard line breaks (CommonMark) with optional spaces
  const normalized = source.replace(/\\\s*\n/g, '  \n');
  let html = md.parse(normalized, { async: false }) as string;

  // Rewrite relative asset references (e.g. `src="assets/..."` or `href="assets/..."`)
  html = html.replace(
    /\b(href|src)=(["'])(?:\.?\/)?(assets\/[^"']+)\2/g,
    (_m, attr: string, quote: string, rel: string) => {
      const cleanRel = rel.replaceAll('\\', '/');
      return `${attr}=${quote}${base}/${cleanRel}${quote}`;
    }
  );

  return html.trim();
}

export function renderInlineMarkdown(source: string | null | undefined, base = SITE_BASE): string {
  if (!source || !source.trim()) return '';
  let html = md.parseInline(source.trim(), { async: false }) as string;
  html = html.replace(
    /\b(href|src)=(["'])(?:\.?\/)?(assets\/[^"']+)\2/g,
    (_m, attr: string, quote: string, rel: string) => {
      const cleanRel = rel.replaceAll('\\', '/');
      return `${attr}=${quote}${base}/${cleanRel}${quote}`;
    }
  );
  return html.trim();
}
