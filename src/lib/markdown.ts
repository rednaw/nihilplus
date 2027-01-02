import katex from 'katex';
import { Marked, type TokenizerAndRendererExtension } from 'marked';
import { publishedRasterRel } from './published-images.ts';
import { SITE_BASE } from './site-config.ts';

function renderKatex(expr: string, displayMode: boolean): string {
  try {
    return katex.renderToString(expr, { displayMode, throwOnError: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Invalid LaTeX math "${expr}": ${message}`);
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Match an inline `$...$` span at the start of `src`, avoiding currency like `$5 and $10`. */
export function matchInlineMath(src: string): { raw: string; expr: string } | null {
  if (!src.startsWith('$') || src.startsWith('$$')) return null;
  if (src.length < 3 || /\s/.test(src[1])) return null;

  for (let i = 1; i < src.length; i++) {
    if (src[i] === '\\') {
      i++;
      continue;
    }
    if (src[i] === '\n' && src[i + 1] === '\n') return null;
    if (src[i] === '$') {
      if (src[i + 1] === '$') return null;
      if (/\s/.test(src[i - 1])) return null;
      if (i + 1 < src.length && /[0-9]/.test(src[i + 1])) return null;
      const expr = src.slice(1, i);
      if (!expr.trim()) return null;
      return { raw: src.slice(0, i + 1), expr };
    }
  }
  return null;
}

const blockMathExtension: TokenizerAndRendererExtension = {
  name: 'blockMath',
  level: 'block',
  start(src) {
    return src.indexOf('$$');
  },
  tokenizer(src) {
    const match = src.match(/^\$\$(?:\r?\n)?([\s\S]+?)(?:\r?\n)?\$\$(?:[ \t]*(?:\r?\n|$))/);
    if (!match) return undefined;
    const expr = match[1].trim();
    if (!expr) return undefined;
    return { type: 'blockMath', raw: match[0], text: expr };
  },
  renderer(token) {
    return `${renderKatex(token.text, true)}\n`;
  }
};

const inlineDisplayMathExtension: TokenizerAndRendererExtension = {
  name: 'inlineDisplayMath',
  level: 'inline',
  start(src) {
    return src.indexOf('$$');
  },
  tokenizer(src) {
    const match = src.match(/^\$\$([\s\S]+?)\$\$/);
    if (!match) return undefined;
    const expr = match[1].trim();
    if (!expr) return undefined;
    return { type: 'inlineDisplayMath', raw: match[0], text: expr };
  },
  renderer(token) {
    return renderKatex(token.text, true);
  }
};

const inlineMathExtension: TokenizerAndRendererExtension = {
  name: 'inlineMath',
  level: 'inline',
  start(src) {
    for (let i = 0; i < src.length; i++) {
      if (src[i] === '$' && src[i - 1] !== '\\' && src[i + 1] !== '$') {
        return i;
      }
    }
    return undefined;
  },
  tokenizer(src) {
    const matched = matchInlineMath(src);
    if (!matched) return undefined;
    return { type: 'inlineMath', raw: matched.raw, text: matched.expr };
  },
  renderer(token) {
    return renderKatex(token.text, false);
  }
};

const md = new Marked({
  gfm: true,
  breaks: false,
  extensions: [blockMathExtension, inlineDisplayMathExtension, inlineMathExtension]
});

function splitUrlSuffix(value: string): { path: string; suffix: string } {
  const index = value.search(/[?#]/);
  if (index === -1) return { path: value, suffix: '' };
  return { path: value.slice(0, index), suffix: value.slice(index) };
}

function publishedUrlPath(path: string): string {
  const { path: bare, suffix } = splitUrlSuffix(path);
  return `${publishedRasterRel(bare)}${suffix}`;
}

function rewriteAssetUrls(html: string, base: string): string {
  return html.replace(
    /\b(href|src)=(["'])(?:\.?\/)?(assets\/[^"']+)\2/g,
    (_m, attr: string, quote: string, rel: string) => {
      const cleanRel = publishedUrlPath(rel.replaceAll('\\', '/'));
      return `${attr}=${quote}${base}/${cleanRel}${quote}`;
    }
  );
}

/** Prefix root-relative `href`/`src` with `base`. Leaves already-prefixed, protocol, and `//` URLs alone. */
function rewriteRootRelativeUrls(html: string, base: string): string {
  return html.replace(
    /\b(href|src)=(["'])(\/(?!\/)[^"']*)\2/g,
    (_m, attr: string, quote: string, path: string) => {
      const published = publishedUrlPath(path);
      if (!base || published === base || published.startsWith(`${base}/`)) {
        return `${attr}=${quote}${published}${quote}`;
      }
      return `${attr}=${quote}${base}${published}${quote}`;
    }
  );
}

function rewriteLocalUrls(html: string, base: string): string {
  return rewriteRootRelativeUrls(rewriteAssetUrls(html, base), base);
}

function atLineStart(source: string, index: number): boolean {
  return index === 0 || source[index - 1] === '\n';
}

function consumeFencedBlock(source: string, index: number): number {
  if (!atLineStart(source, index)) return -1;
  let i = index;
  let spaces = 0;
  while (i < source.length && source[i] === ' ' && spaces < 3) {
    i++;
    spaces++;
  }
  const fence = source[i];
  if (fence !== '`' && fence !== '~') return -1;
  let width = 0;
  while (source[i + width] === fence) width++;
  if (width < 3) return -1;

  let cursor = i + width;
  while (cursor < source.length && source[cursor] !== '\n') cursor++;
  if (cursor < source.length) cursor++;

  while (cursor < source.length) {
    let p = cursor;
    let indent = 0;
    while (p < source.length && source[p] === ' ' && indent < 3) {
      p++;
      indent++;
    }
    let close = 0;
    while (source[p + close] === fence) close++;
    if (close >= width) {
      let end = p + close;
      while (end < source.length && source[end] !== '\n') end++;
      if (end < source.length) end++;
      return end;
    }
    while (cursor < source.length && source[cursor] !== '\n') cursor++;
    if (cursor < source.length) cursor++;
  }
  return source.length;
}

function consumeInlineCode(source: string, index: number): number {
  if (source[index] !== '`') return -1;
  let width = 0;
  while (source[index + width] === '`') width++;
  let i = index + width;
  while (i < source.length) {
    if (source[i] === '`') {
      let close = 0;
      while (source[i + close] === '`') close++;
      if (close === width) return i + close;
      i += close;
      continue;
    }
    i++;
  }
  return -1;
}

/**
 * Turn a trailing `\` hard break into two spaces, without touching math,
 * fenced/inline code, or treating a following blank line as part of the break.
 */
function rewriteHardLineBreaks(source: string): string {
  let out = '';
  let i = 0;

  while (i < source.length) {
    const fenceEnd = consumeFencedBlock(source, i);
    if (fenceEnd !== -1) {
      out += source.slice(i, fenceEnd);
      i = fenceEnd;
      continue;
    }

    const codeEnd = consumeInlineCode(source, i);
    if (codeEnd !== -1) {
      out += source.slice(i, codeEnd);
      i = codeEnd;
      continue;
    }

    if (source.startsWith('$$', i)) {
      const close = source.indexOf('$$', i + 2);
      if (close !== -1) {
        out += source.slice(i, close + 2);
        i = close + 2;
        continue;
      }
    }

    if (source[i] === '$' && source[i - 1] !== '\\' && source[i + 1] !== '$') {
      const matched = matchInlineMath(source.slice(i));
      if (matched) {
        out += matched.raw;
        i += matched.raw.length;
        continue;
      }
    }

    if (source[i] === '\\') {
      const hardBreak = source.slice(i).match(/^\\[ \t]*\r?\n/);
      if (hardBreak) {
        out += '  \n';
        i += hardBreak[0].length;
        continue;
      }
    }

    out += source[i];
    i++;
  }

  return out;
}

/**
 * Render trusted local Markdown + LaTeX math (`$...$` / `$$...$$`) to HTML
 * and rewrite relative `assets/...` URLs and root-relative links to respect SITE_BASE.
 */
export function renderMarkdown(source: string | null | undefined, base = SITE_BASE): string {
  if (!source || !source.trim()) return '';

  const html = md.parse(rewriteHardLineBreaks(source), { async: false }) as string;
  return rewriteLocalUrls(html, base).trim();
}

export function renderInlineMarkdown(source: string | null | undefined, base = SITE_BASE): string {
  if (!source || !source.trim()) return '';
  const html = md.parseInline(source.trim(), { async: false }) as string;
  return rewriteLocalUrls(html, base).trim();
}

/**
 * Render `$...$` and `$$...$$` math inside plain text (e.g. BibTeX titles),
 * HTML-escaping surrounding text and turning `\$` into a literal `$`.
 */
export function renderMathInText(source: string | null | undefined): string {
  if (!source) return '';
  let out = '';
  let i = 0;

  while (i < source.length) {
    if (source[i] === '\\' && source[i + 1] === '$') {
      out += '$';
      i += 2;
      continue;
    }

    if (source.startsWith('$$', i)) {
      const close = source.indexOf('$$', i + 2);
      if (close !== -1) {
        const expr = source.slice(i + 2, close).trim();
        if (expr) {
          out += renderKatex(expr, true);
          i = close + 2;
          continue;
        }
      }
    }

    if (source[i] === '$') {
      const matched = matchInlineMath(source.slice(i));
      if (matched) {
        out += renderKatex(matched.expr, false);
        i += matched.raw.length;
        continue;
      }
    }

    out += escapeHtml(source[i]);
    i++;
  }

  return out;
}
