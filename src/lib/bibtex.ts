import { matchInlineMath } from './markdown.ts';

export interface BibEntry {
  key: string;
  type: string;
  title: string;
  authors: string[];
  editors: string[];
  year: number | null;
  month: string;
  venue: string;
  volume: string;
  number: string;
  pages: string;
  publisher: string;
  series: string;
  note: string;
  abstract: string;
  doi: string;
  urlPaper: string;
  urlLink: string;
  urlSlides: string;
  raw: string;
}

export interface BibDiagnostic {
  line: number;
  key?: string;
  message: string;
}

export interface PublicationEntry extends BibEntry {
  titleHtml: string;
  abstractHtml: string;
}

interface ParsedField {
  value: string;
  line: number;
}

const STANDARD_MACROS: Record<string, string> = {
  jan: 'January', feb: 'February', mar: 'March', apr: 'April', may: 'May', jun: 'June',
  jul: 'July', aug: 'August', sep: 'September', oct: 'October', nov: 'November', dec: 'December'
};

const ENTRY_TYPES = new Set([
  'article', 'book', 'booklet', 'conference', 'inbook', 'incollection', 'inproceedings',
  'manual', 'mastersthesis', 'misc', 'phdthesis', 'proceedings', 'techreport', 'unpublished',
  'online', 'software', 'dataset', 'preprint', 'thesis', 'collection', 'report',
  'string', 'preamble', 'comment'
]);

const COMBINING_ACCENTS: Record<string, string> = {
  '"': '\u0308', "'": '\u0301', '`': '\u0300', '^': '\u0302', '~': '\u0303', '=': '\u0304',
  '.': '\u0307', c: '\u0327', v: '\u030C', u: '\u0306', H: '\u030B', k: '\u0328', r: '\u030A',
  d: '\u0323', b: '\u0331'
};

const LATEX_SYMBOLS: Record<string, string> = {
  o: 'ø', O: 'Ø', aa: 'å', AA: 'Å', ae: 'æ', AE: 'Æ', oe: 'œ', OE: 'Œ',
  ss: 'ß', SS: 'ẞ', l: 'ł', L: 'Ł', dh: 'ð', DH: 'Ð', dj: 'đ', DJ: 'Đ',
  th: 'þ', TH: 'Þ', i: 'ı', j: 'ȷ', ldots: '…', dots: '…',
  textendash: '–', textemdash: '—', textasciitilde: '~',
  textquotedblleft: '“', textquotedblright: '”', textquoteleft: '‘', textquoteright: '’'
};

const TEXT_WRAPPERS = new Set([
  'emph', 'textit', 'textbf', 'texttt', 'textsc', 'textsf', 'textrm',
  'textup', 'textsl', 'text', 'mbox', 'underline', 'url'
]);
const TEXT_SWITCHES = new Set(['em', 'it', 'bf', 'tt', 'sc', 'rm', 'sf', 'sl']);

const UNKNOWN_LATEX_RE = /\\(?:[a-zA-Z]+|[^a-zA-Z\s]|$)/g;

function findMatchingBrace(text: string, openIdx: number): number {
  let depth = 1;
  for (let i = openIdx + 1; i < text.length; i++) {
    if (text[i] === '\\' && (text[i + 1] === '{' || text[i + 1] === '}')) { i++; continue; }
    if (text[i] === '{') depth++;
    else if (text[i] === '}' && --depth === 0) return i;
  }
  return -1;
}

/** Unwrap `\emph{x}` and `{\em x}` formatting commands while keeping inner content. */
function unwrapTextCommands(input: string): string {
  let out = '';
  for (let i = 0; i < input.length; ) {
    if (input[i] === '{' && input[i + 1] === '\\') {
      const m = input.slice(i + 2).match(/^([a-zA-Z]+)(?=\s|\{)/);
      const close = m && TEXT_SWITCHES.has(m[1]) ? findMatchingBrace(input, i) : -1;
      if (m && close !== -1) {
        out += unwrapTextCommands(input.slice(i + 2 + m[1].length, close).trimStart());
        i = close + 1;
        continue;
      }
    }
    if (input[i] === '\\') {
      const m = input.slice(i + 1).match(/^([a-zA-Z]+) *\{/);
      const bracePos = m ? i + m[0].length : -1;
      const close = m && TEXT_WRAPPERS.has(m[1]) ? findMatchingBrace(input, bracePos) : -1;
      if (close !== -1) {
        out += unwrapTextCommands(input.slice(bracePos + 1, close));
        i = close + 1;
        continue;
      }
    }
    out += input[i++];
  }
  return out;
}

function collectUnknownLatex(text: string): string[] {
  const unknown: string[] = [];
  for (const m of text.matchAll(UNKNOWN_LATEX_RE)) {
    if (!unknown.includes(m[0])) unknown.push(m[0]);
  }
  return unknown;
}

function applyAccent(match: string, accent: string, rawLetter: string): string {
  const comb = COMBINING_ACCENTS[accent];
  if (!comb) return match;
  const base = rawLetter === '\\i' ? 'i' : rawLetter === '\\j' ? 'j' : rawLetter;
  return (base + comb).normalize('NFC');
}

function finalizeEscapes(
  input: string,
  collapseWhitespace: boolean
): { text: string; unknownCommands: string[] } {
  const literals: string[] = [];
  const stash = (ch: string) => `\uE000L${literals.push(ch) - 1}\uE001`;
  const stashed = input
    .replace(/\\textbackslash(?:\{\}|(?![a-zA-Z]))/g, () => stash('\\'))
    .replace(/\\\{/g, () => stash('{'))
    .replace(/\\\}/g, () => stash('}'))
    .replace(/\\([&%_#$])/g, '$1');

  const unknownCommands = collectUnknownLatex(stashed);
  let text = stashed.replace(/[{}]/g, '');
  if (collapseWhitespace) text = text.replace(/\s+/g, ' ');
  text = text.trim().replace(/\uE000L(\d+)\uE001/g, (_m, idx: string) => literals[Number(idx)]);
  return { text, unknownCommands };
}

function stashMathSpans(input: string, mathSpans: string[]): string {
  let out = '';
  let i = 0;
  while (i < input.length) {
    if (input.startsWith('$$', i)) {
      const close = input.indexOf('$$', i + 2);
      if (close !== -1) {
        mathSpans.push(input.slice(i, close + 2));
        out += `\uE000M${mathSpans.length - 1}\uE001`;
        i = close + 2;
        continue;
      }
    }
    if (input[i] === '$' && input[i - 1] !== '\\') {
      const matched = matchInlineMath(input.slice(i));
      if (matched) {
        mathSpans.push(matched.raw);
        out += `\uE000M${mathSpans.length - 1}\uE001`;
        i += matched.raw.length;
        continue;
      }
    }
    out += input[i];
    i++;
  }
  return out;
}

function decodeLatexInternal(input: string): { text: string; unknownCommands: string[] } {
  const mathSpans: string[] = [];
  const prepared = unwrapTextCommands(stashMathSpans(input.trim(), mathSpans))
    .replace(
      /\{\\(["'`^~=.])(?:\{(\\?[a-zA-Z])\}|(\\?[a-zA-Z]))\}|\\(["'`^~=.])(?:\{(\\?[a-zA-Z])\}|([a-zA-Z]))/g,
      (m, a1?: string, l1?: string, l2?: string, a2?: string, l3?: string, l4?: string) =>
        applyAccent(m, (a1 ?? a2)!, (l1 ?? l2 ?? l3 ?? l4)!)
    )
    .replace(
      /\{\\([cvuHkrdb])(?:\{(\\?[a-zA-Z])\}|\s+(\\?[a-zA-Z]))\}|\\([cvuHkrdb])(?:\{(\\?[a-zA-Z])\}|\s+(\\?[a-zA-Z]))/g,
      (m, a1?: string, l1?: string, l2?: string, a2?: string, l3?: string, l4?: string) =>
        applyAccent(m, (a1 ?? a2)!, (l1 ?? l2 ?? l3 ?? l4)!)
    )
    .replace(
      /\{\\([a-zA-Z]+)\}|\\([a-zA-Z]+)\{\}|\\([a-zA-Z]+)(?![a-zA-Z])/g,
      (m, c1?: string, c2?: string, c3?: string) => LATEX_SYMBOLS[c1 ?? c2 ?? c3 ?? ''] ?? m
    )
    .replace(/\\[,;: ]/g, ' ')
    .replace(/\\[-/!]/g, '')
    .replace(/---/g, '—')
    .replace(/--/g, '–');

  const { text, unknownCommands } = finalizeEscapes(prepared, true);
  return {
    text: text.replace(/\uE000M(\d+)\uE001/g, (_m, idx: string) => mathSpans[Number(idx)]),
    unknownCommands
  };
}

export function decodeLatex(input: string): string {
  const { text, unknownCommands } = decodeLatexInternal(input);
  if (unknownCommands.length > 0) throw new Error(`Unknown LaTeX command "${unknownCommands[0]}"`);
  return text;
}

function decodeLatexUrl(input: string): { url: string; unknownCommands: string[] } {
  let raw = input.trim();
  if (!raw) return { url: '', unknownCommands: [] };
  if (raw.startsWith('\\url{') && findMatchingBrace(raw, 4) === raw.length - 1) {
    raw = raw.slice(5, -1).trim();
  }
  const { text, unknownCommands } = finalizeEscapes(raw.replace(/\\~(?:\{\})?/g, '~'), false);
  return { url: text, unknownCommands };
}

/** Split a BibTeX string at brace depth 0 wherever `matchSep` returns a positive separator length. */
function splitTopLevel(raw: string, matchSep: (s: string, i: number) => number): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === '\\' && (raw[i + 1] === '{' || raw[i + 1] === '}')) { i++; continue; }
    if (ch === '{') depth++;
    else if (ch === '}' && depth > 0) depth--;
    else if (depth === 0) {
      const sepLen = matchSep(raw, i);
      if (sepLen > 0) {
        parts.push(raw.slice(start, i));
        i += sepLen - 1;
        start = i + 1;
      }
    }
  }
  parts.push(raw.slice(start));
  return parts;
}

function splitNamesWithErrors(raw: string): { names: string[]; unknownCommands: string[] } {
  if (!raw.trim()) return { names: [], unknownCommands: [] };
  const names: string[] = [];
  const unknownCommands: string[] = [];

  const rawNames = splitTopLevel(raw, (s, i) =>
    /\s/.test(s[i]) ? (s.slice(i).match(/^\s+and\s+/i)?.[0].length ?? 0) : 0
  );

  for (const part of rawNames) {
    const trimmed = part.trim();
    if (!trimmed) continue;

    const decoded = splitTopLevel(trimmed, (s, i) => (s[i] === ',' ? 1 : 0)).map((piece) => {
      const res = decodeLatexInternal(piece);
      for (const cmd of res.unknownCommands) {
        if (!unknownCommands.includes(cmd)) unknownCommands.push(cmd);
      }
      return res.text;
    });

    let name = '';
    if (decoded.length === 1) {
      name = decoded[0];
    } else if (decoded.length === 2) {
      const [last, first] = decoded;
      name = first && last ? `${first} ${last}` : first || last;
    } else {
      // Standard 3-part BibTeX form: "von Last, Jr., First" -> "First von Last, Jr."
      const [last, jr, ...rest] = decoded;
      const first = rest.filter(Boolean).join(' ');
      const base = first && last ? `${first} ${last}` : first || last;
      name = jr ? (base ? `${base}, ${jr}` : jr) : base;
    }
    if (name) names.push(name);
  }
  return { names, unknownCommands };
}

function normalizeDoiUrl(raw: string): string {
  const clean = raw.trim();
  if (!clean) return '';
  return /^https?:\/\//i.test(clean) ? clean : `https://doi.org/${clean}`;
}

export function formatAuthors(authors: string[]): string {
  if (authors.length === 0) return '';
  if (authors.length === 1) return authors[0];
  if (authors.length === 2) return `${authors[0]} and ${authors[1]}`;
  return `${authors.slice(0, -1).join(', ')}, and ${authors[authors.length - 1]}`;
}

function lineStarts(source: string): number[] {
  const starts = [0];
  for (let i = 0; i < source.length; i++) {
    if (source[i] === '\n') starts.push(i + 1);
  }
  return starts;
}

function lineAt(starts: number[], index: number): number {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (starts[mid] <= index) lo = mid;
    else hi = mid - 1;
  }
  return lo + 1;
}

function isEscaped(text: string, index: number): boolean {
  let count = 0;
  for (let j = index - 1; j >= 0 && text[j] === '\\'; j--) count++;
  return count % 2 === 1;
}

function skipIgnored(input: string, i: number, includeCommas = false): number {
  while (i < input.length) {
    if (/\s/.test(input[i]) || (includeCommas && input[i] === ',')) i++;
    else if (input[i] === '%') while (i < input.length && input[i] !== '\n') i++;
    else break;
  }
  return i;
}

/** Find index just past closing `}` or `)` of an entry, honoring field-level `%` comments and literal `%` in values. */
function scanEntryEnd(source: string, openPos: number, openChar: '{' | '(', isComment: boolean): number {
  const closeChar = openChar === '{' ? '}' : ')';
  const baseDepth = isComment ? 1 : openChar === '{' ? 1 : 0;
  let braceDepth = baseDepth;
  let inQuote = false;

  for (let pos = openPos + 1; pos < source.length; pos++) {
    const ch = source[pos];
    if (ch === '\\' && (source[pos + 1] === '{' || source[pos + 1] === '}')) {
      pos++;
      continue;
    }
    if (isComment) {
      if (ch === openChar) braceDepth++;
      else if (ch === closeChar && --braceDepth === 0) return pos + 1;
      continue;
    }

    const atFieldLevel = braceDepth === baseDepth && !inQuote;
    if (atFieldLevel && ch === '%') {
      while (pos < source.length && source[pos] !== '\n') pos++;
      continue;
    }
    if (ch === '"' && braceDepth === baseDepth && !isEscaped(source, pos)) {
      inQuote = !inQuote;
    } else if (ch === '{') {
      braceDepth++;
    } else if (ch === '}') {
      if (openChar === '{' && --braceDepth === 0) return pos + 1;
      if (openChar === '(' && braceDepth > 0) braceDepth--;
    } else if (openChar === '(' && ch === ')' && atFieldLevel) {
      return pos + 1;
    }
  }
  return -1;
}

function extractKeyPreview(source: string, bodyStart: number, endPos: number): string | undefined {
  const slice = source.slice(bodyStart, endPos === -1 ? source.length : endPos - 1);
  const comma = slice.indexOf(',');
  if (comma === -1) return undefined;
  const candidate = slice.slice(0, comma).trim();
  return candidate && !/[\s{}()]/.test(candidate) ? candidate : undefined;
}

function isAtLineStart(source: string, index: number): boolean {
  let j = index - 1;
  while (j >= 0 && (source[j] === ' ' || source[j] === '\t')) j--;
  return j < 0 || source[j] === '\n' || source[j] === '\r';
}

/** Parse a BibTeX source string into structured entries and actionable diagnostics. */
export function parseBibtexWithDiagnostics(source: string): {
  entries: BibEntry[];
  diagnostics: BibDiagnostic[];
} {
  const entries: BibEntry[] = [];
  const diagnostics: BibDiagnostic[] = [];
  const seenKeys = new Map<string, number>();
  const macros = new Map<string, string>(Object.entries(STANDARD_MACROS));
  const starts = lineStarts(source);

  const addDiag = (offset: number, message: string, key?: string) => {
    diagnostics.push({ line: lineAt(starts, offset), ...(key !== undefined ? { key } : {}), message });
  };

  const parseValue = (
    input: string,
    startIndex: number,
    baseOffset: number,
    entryKey: string | undefined,
    label: string
  ): { value: string; nextIndex: number } => {
    const parts: string[] = [];
    let i = startIndex;

    while ((i = skipIgnored(input, i)) < input.length) {
      if (input[i] === '{') {
        const start = i++;
        let depth = 1;
        while (i < input.length && depth > 0) {
          if (input[i] === '\\' && (input[i + 1] === '{' || input[i + 1] === '}')) {
            i += 2;
            continue;
          }
          if (input[i] === '{') depth++;
          else if (input[i] === '}') depth--;
          i++;
        }
        if (depth !== 0) addDiag(baseOffset + start, `Unclosed "{" in ${label}`, entryKey);
        parts.push(input.slice(start + 1, depth === 0 ? i - 1 : i));
      } else if (input[i] === '"') {
        const start = i++;
        let depth = 0;
        while (i < input.length) {
          if (input[i] === '{') depth++;
          else if (input[i] === '}' && depth > 0) depth--;
          else if (input[i] === '"' && depth === 0 && !isEscaped(input, i)) break;
          i++;
        }
        if (i >= input.length) addDiag(baseOffset + start, `Unclosed quote in ${label}`, entryKey);
        parts.push(input.slice(start + 1, i));
        if (input[i] === '"') i++;
      } else {
        const start = i;
        while (i < input.length && !/[\s,#%]/.test(input[i])) i++;
        const token = input.slice(start, i);
        if (!token) { addDiag(baseOffset + start, `Expected value in ${label}`, entryKey); break; }
        const expanded = /^\d+$/.test(token) ? token : macros.get(token.toLowerCase());
        if (expanded !== undefined) {
          parts.push(expanded);
        } else {
          addDiag(baseOffset + start, `Undefined @string macro "${token}" in ${label}`, entryKey);
          parts.push(token);
        }
      }

      const after = skipIgnored(input, i);
      if (input[after] === '#') {
        i = skipIgnored(input, after + 1);
        if (i >= input.length || input[i] === ',') {
          addDiag(baseOffset + after, `Expected value after "#" in ${label}`, entryKey);
          break;
        }
        continue;
      }
      i = after;
      break;
    }
    return { value: parts.join('').trim(), nextIndex: i };
  };

  const parseStringDef = (body: string, bodyOffset: number) => {
    let i = skipIgnored(body, 0);
    const start = i;
    while (i < body.length && /[a-zA-Z0-9_:-]/.test(body[i])) i++;
    const name = body.slice(start, i).toLowerCase();
    if (!name) {
      addDiag(bodyOffset + start, i < body.length ? `Unexpected character "${body[start]}" in @string definition` : 'Empty @string definition');
      return;
    }
    i = skipIgnored(body, i);
    if (body[i] !== '=') { addDiag(bodyOffset + start, `Expected "=" after @string name "${name}"`); return; }
    i = skipIgnored(body, i + 1);
    if (i >= body.length) { addDiag(bodyOffset + start, `Missing value in @string "${name}"`); return; }
    macros.set(name, parseValue(body, i, bodyOffset, undefined, `@string "${name}"`).value);
  };

  const parseFields = (input: string, baseOffset: number, entryKey: string): Record<string, ParsedField> => {
    const fields: Record<string, ParsedField> = {};
    let i = 0;
    while ((i = skipIgnored(input, i, true)) < input.length) {
      const start = i;
      while (i < input.length && /[a-zA-Z0-9_-]/.test(input[i])) i++;
      const name = input.slice(start, i).toLowerCase();
      if (!name) { addDiag(baseOffset + start, `Unexpected character "${input[start]}" in field list`, entryKey); i++; continue; }
      i = skipIgnored(input, i);
      if (input[i] !== '=') {
        addDiag(baseOffset + start, `Expected "=" after field "${name}"`, entryKey);
        while (i < input.length && input[i] !== ',') i++;
        continue;
      }
      i = skipIgnored(input, i + 1);
      if (i >= input.length) {
        addDiag(baseOffset + start, `Missing value in field "${name}"`, entryKey);
        break;
      }
      const { value, nextIndex } = parseValue(input, i, baseOffset, entryKey, `field "${name}"`);
      i = nextIndex;
      if (fields[name]) {
        addDiag(baseOffset + start, `Duplicate field "${name}"`, entryKey);
      }
      fields[name] = { value, line: lineAt(starts, baseOffset + start) };
    }
    return fields;
  };

  let i = 0;
  let justClosedEntry = false;

  while (i < source.length) {
    const ch = source[i];
    if (/\s/.test(ch)) {
      if (ch === '\n' || ch === '\r') justClosedEntry = false;
      i++;
      continue;
    }
    if (ch === '%') {
      while (i < source.length && source[i] !== '\n') i++;
      justClosedEntry = false;
      continue;
    }

    if (ch === '@') {
      justClosedEntry = false;
      const at = i;
      const entryLine = lineAt(starts, at);
      let pos = at + 1;
      while (pos < source.length && /[a-zA-Z]/.test(source[pos])) pos++;
      const type = source.slice(at + 1, pos).toLowerCase();
      while (pos < source.length && /\s/.test(source[pos])) pos++;
      if (source[pos] !== '{' && source[pos] !== '(') { i = pos + 1; continue; }

      const openChar = source[pos] as '{' | '(';
      const closeChar = openChar === '{' ? '}' : ')';
      const bodyStart = pos + 1;
      const endPos = scanEntryEnd(source, pos, openChar, type === 'comment');

      if (endPos === -1) {
        addDiag(at, `Unclosed @${type} entry (missing closing "${closeChar}")`, extractKeyPreview(source, bodyStart, -1));
        break;
      }

      const raw = source.slice(at, endPos).trim();
      const body = source.slice(bodyStart, endPos - 1);
      i = endPos;
      justClosedEntry = true;

      if (type === 'comment' || type === 'preamble') continue;
      if (type === 'string') { parseStringDef(body, bodyStart); continue; }

      let keyPos = skipIgnored(body, 0);
      const keyStart = keyPos;
      while (keyPos < body.length && !/[\s,%]/.test(body[keyPos])) keyPos++;
      const key = body.slice(keyStart, keyPos).trim();
      const afterKey = skipIgnored(body, keyPos);

      if (body[afterKey] !== ',') { addDiag(at, `Missing comma after citation key in @${type} entry`); continue; }
      if (!key) { addDiag(at, `Empty citation key in @${type} entry`); continue; }

      const prevLine = seenKeys.get(key);
      if (prevLine !== undefined) {
        addDiag(at, `Duplicate citation key "${key}" (first defined on line ${prevLine})`, key);
      } else {
        seenKeys.set(key, entryLine);
      }

      const fields = parseFields(body.slice(afterKey + 1), bodyStart + afterKey + 1, key);
      const reportUnknown = (fieldName: string, field: ParsedField | undefined, unknown: string[]) => {
        if (!field) return;
        for (const cmd of unknown) {
          diagnostics.push({ line: field.line, key, message: `Unknown LaTeX command "${cmd}" in field "${fieldName}"` });
        }
      };
      const decodeField = (fieldName: string, field: ParsedField | undefined): string => {
        if (!field) return '';
        const res = decodeLatexInternal(field.value);
        reportUnknown(fieldName, field, res.unknownCommands);
        return res.text;
      };
      const decodeUrl = (fieldName: string, field: ParsedField | undefined): string => {
        if (!field) return '';
        const res = decodeLatexUrl(field.value);
        reportUnknown(fieldName, field, res.unknownCommands);
        return res.url;
      };

      const yearMatch = (fields.year?.value ?? '').match(/\d{4}/);
      const doi = normalizeDoiUrl(decodeUrl('doi', fields.doi));
      const urlLink = decodeUrl(fields.url_link ? 'url_link' : 'url', fields.url_link ?? fields.url);
      const authorRes = splitNamesWithErrors(fields.author?.value ?? '');
      const editorRes = splitNamesWithErrors(fields.editor?.value ?? '');
      reportUnknown('author', fields.author, authorRes.unknownCommands);
      reportUnknown('editor', fields.editor, editorRes.unknownCommands);

      entries.push({
        key,
        type,
        title: decodeField('title', fields.title),
        authors: authorRes.names,
        editors: editorRes.names,
        year: yearMatch ? Number(yearMatch[0]) : null,
        month: decodeField('month', fields.month),
        venue: decodeField(
          fields.journal
            ? 'journal'
            : fields.booktitle
              ? 'booktitle'
              : fields.school
                ? 'school'
                : fields.institution
                  ? 'institution'
                  : 'howpublished',
          fields.journal ?? fields.booktitle ?? fields.school ?? fields.institution ?? fields.howpublished
        ),
        volume: decodeField('volume', fields.volume),
        number: decodeField('number', fields.number),
        pages: decodeField('pages', fields.pages),
        publisher: decodeField('publisher', fields.publisher),
        series: decodeField('series', fields.series),
        note: decodeField('note', fields.note),
        abstract: decodeField('abstract', fields.abstract),
        doi,
        urlPaper: decodeUrl('url_paper', fields.url_paper),
        urlLink: urlLink && urlLink !== doi ? urlLink : '',
        urlSlides: decodeUrl('url_slides', fields.url_slides),
        raw
      });
      continue;
    }

    if (/[a-zA-Z]/.test(ch) && (isAtLineStart(source, i) || justClosedEntry)) {
      const wordStart = i;
      let wordEnd = i;
      while (wordEnd < source.length && /[a-zA-Z]/.test(source[wordEnd])) wordEnd++;
      const word = source.slice(wordStart, wordEnd).toLowerCase();

      if (ENTRY_TYPES.has(word)) {
        let delimPos = wordEnd;
        while (delimPos < source.length && (source[delimPos] === ' ' || source[delimPos] === '\t')) delimPos++;
        const delim = source[delimPos];
        if (delim === '{' || (delim === '(' && delimPos === wordEnd)) {
          const endPos = scanEntryEnd(source, delimPos, delim, word === 'comment');
          addDiag(wordStart, `Missing "@" before entry type "${word}"`, extractKeyPreview(source, delimPos + 1, endPos));
          i = endPos === -1 ? source.length : endPos;
          justClosedEntry = endPos !== -1;
          continue;
        }
      }

      justClosedEntry = false;
      i = wordEnd;
      continue;
    }

    justClosedEntry = false;
    i++;
  }

  diagnostics.sort((a, b) => a.line - b.line);
  return { entries, diagnostics };
}

/** Parse a BibTeX source string into structured entries. */
export function parseBibtex(source: string): BibEntry[] {
  return parseBibtexWithDiagnostics(source).entries;
}
