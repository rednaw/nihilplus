import { renderInlineMarkdown } from './markdown.ts';

const DEFAULT_DESCRIPTION =
  'NihilPlus studies neglect-zero: cases where everyday reasoning diverges from classical logic.';

const SUPERSCRIPT: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '+': '⁺',
  '-': '⁻',
  '−': '⁻',
  '=': '⁼',
  '(': '⁽',
  ')': '⁾',
  n: 'ⁿ',
  i: 'ⁱ'
};

const SUBSCRIPT: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉',
  '+': '₊',
  '-': '₋',
  '−': '₋',
  '=': '₌',
  '(': '₍',
  ')': '₎',
  a: 'ₐ',
  e: 'ₑ',
  h: 'ₕ',
  i: 'ᵢ',
  j: 'ⱼ',
  k: 'ₖ',
  l: 'ₗ',
  m: 'ₘ',
  n: 'ₙ',
  o: 'ₒ',
  p: 'ₚ',
  r: 'ᵣ',
  s: 'ₛ',
  t: 'ₜ',
  u: 'ᵤ',
  v: 'ᵥ',
  x: 'ₓ'
};

const ACCENT: Record<string, string> = {
  '^': '\u0302',
  'ˆ': '\u0302',
  '~': '\u0303',
  '˜': '\u0303',
  'ˉ': '\u0304',
  '¯': '\u0304',
  '→': '\u20d7',
  '⃗': '\u20d7',
  '˙': '\u0307',
  '.': '\u0307'
};

type MathNode = { tag: string; children: Array<MathNode | string> };

function decodeEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(Number(dec)));
}

function parseMathml(xml: string): MathNode {
  const root: MathNode = { tag: '#root', children: [] };
  const stack = [root];
  const token = /<\/?([A-Za-z][\w:.-]*)\b[^>]*\/?>|[^<]+/g;
  for (const match of xml.matchAll(token)) {
    const raw = match[0];
    if (raw.startsWith('</')) {
      if (stack.length > 1) stack.pop();
      continue;
    }
    if (raw.startsWith('<')) {
      const node: MathNode = { tag: match[1] ?? '', children: [] };
      stack[stack.length - 1]?.children.push(node);
      if (!raw.endsWith('/>')) stack.push(node);
      continue;
    }
    stack[stack.length - 1]?.children.push(decodeEntities(raw));
  }
  return root;
}

function mapScript(text: string, table: Record<string, string>): string | null {
  let out = '';
  for (const char of text) {
    const mapped = table[char];
    if (!mapped) return null;
    out += mapped;
  }
  return out;
}

function wrap(text: string): string {
  return /[+\-−/=,]/.test(text) || /\s/.test(text) ? `(${text})` : text;
}

function linearizeNode(node: MathNode | string): string {
  if (typeof node === 'string') return node;
  if (node.tag === 'annotation' || node.tag === 'annotation-xml') return '';

  const parts = node.children.map(linearizeNode);
  const joined = parts.join('');

  if (node.tag === 'mfrac') {
    return `${wrap(parts[0] ?? '')}/${wrap(parts[1] ?? '')}`;
  }
  if (node.tag === 'msqrt') {
    const inner = joined;
    return inner.length === 1 || /^[\w∅φψθαβγλμσπΔΣ]+$/.test(inner) ? `√${inner}` : `√(${inner})`;
  }
  if (node.tag === 'msup') {
    const base = wrap(parts[0] ?? '');
    const exp = parts[1] ?? '';
    return `${base}${mapScript(exp, SUPERSCRIPT) ?? `^${wrap(exp)}`}`;
  }
  if (node.tag === 'msub') {
    const base = wrap(parts[0] ?? '');
    const sub = parts[1] ?? '';
    return `${base}${mapScript(sub, SUBSCRIPT) ?? `_${wrap(sub)}`}`;
  }
  if (node.tag === 'msubsup') {
    const base = wrap(parts[0] ?? '');
    const sub = parts[1] ?? '';
    const exp = parts[2] ?? '';
    return `${base}${mapScript(sub, SUBSCRIPT) ?? `_${wrap(sub)}`}${mapScript(exp, SUPERSCRIPT) ?? `^${wrap(exp)}`}`;
  }
  if (node.tag === 'mover') {
    const base = parts[0] ?? '';
    const accent = ACCENT[parts[1] ?? ''] ?? parts[1] ?? '';
    return `${base}${accent}`;
  }
  if (node.tag === 'munder') {
    const base = wrap(parts[0] ?? '');
    const sub = parts[1] ?? '';
    return `${base}${mapScript(sub, SUBSCRIPT) ?? `_${wrap(sub)}`}`;
  }
  if (node.tag === 'munderover') {
    const base = wrap(parts[0] ?? '');
    const sub = parts[1] ?? '';
    const exp = parts[2] ?? '';
    return `${base}${mapScript(sub, SUBSCRIPT) ?? `_${wrap(sub)}`}${mapScript(exp, SUPERSCRIPT) ?? `^${wrap(exp)}`}`;
  }
  if (node.tag === 'mspace') return ' ';
  return joined;
}

function linearizeMathml(mathml: string): string {
  return linearizeNode(parseMathml(mathml)).replace(/\s+/g, ' ').trim();
}

function replaceKatex(html: string): string {
  let out = '';
  let i = 0;
  while (i < html.length) {
    const start = html.indexOf('<span class="katex', i);
    if (start === -1) {
      out += html.slice(i);
      break;
    }
    out += html.slice(i, start);
    let depth = 0;
    let j = start;
    let end = -1;
    while (j < html.length) {
      if (html.startsWith('<span', j)) {
        depth++;
        j += 5;
        continue;
      }
      if (html.startsWith('</span>', j)) {
        depth--;
        j += 7;
        if (depth === 0) {
          end = j;
          break;
        }
        continue;
      }
      j++;
    }
    if (end === -1) {
      out += html.slice(start);
      break;
    }
    const chunk = html.slice(start, end);
    const mathml = chunk.match(/<math[\s\S]*?<\/math>/)?.[0];
    out += mathml ? linearizeMathml(mathml) : chunk.replace(/<[^>]+>/g, '');
    i = end;
  }
  return out;
}

function stripTags(source: string): string {
  return decodeEntities(source.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

/** Strip tags and turn KaTeX or `$…$` math into linear Unicode. */
export function plainText(source: string): string {
  if (!source) return '';
  const html = /<[A-Za-z/!]/.test(source) ? source : renderInlineMarkdown(source);
  return stripTags(replaceKatex(html));
}

/** Turn HTML or plain text into a short meta description. */
export function metaDescription(source: string, fallback = DEFAULT_DESCRIPTION): string {
  const text = plainText(source);
  const value = text || fallback;
  if (value.length <= 160) return value;
  const clipped = value.slice(0, 157).replace(/\s+\S*$/, '');
  return `${clipped || value.slice(0, 157)}…`;
}
