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
  address: string;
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

const DIACRITIC_MAP: Record<string, Record<string, string>> = {
  '"': { a: 'ä', e: 'ë', i: 'ï', o: 'ö', u: 'ü', y: 'ÿ', A: 'Ä', E: 'Ë', I: 'Ï', O: 'Ö', U: 'Ü' },
  "'": { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú', y: 'ý', c: 'ć', n: 'ń', s: 'ś', z: 'ź', A: 'Á', E: 'É', I: 'Í', O: 'Ó', U: 'Ú' },
  '`': { a: 'à', e: 'è', i: 'ì', o: 'ò', u: 'ù', A: 'À', E: 'È', I: 'Ì', O: 'Ò', U: 'Ù' },
  '^': { a: 'â', e: 'ê', i: 'î', o: 'ô', u: 'û', A: 'Â', E: 'Ê', I: 'Î', O: 'Ô', U: 'Û' },
  '~': { a: 'ã', n: 'ñ', o: 'õ', A: 'Ã', N: 'Ñ', O: 'Õ' },
  c: { c: 'ç', C: 'Ç' },
  v: { c: 'č', s: 'š', z: 'ž', C: 'Č', S: 'Š', Z: 'Ž' }
};

const MATH_SPAN_RE = /\$\$[\s\S]+?\$\$|(?<!\\)\$(?!\s)(?:\\.|[^$\\\n])+(?<!\s)\$/g;

export function decodeLatex(input: string): string {
  // Preserve $...$ and $$...$$ math segments verbatim so braces like \mathbf{BSML} survive
  const mathSpans: string[] = [];
  let text = input.trim().replace(MATH_SPAN_RE, (match) => {
    const idx = mathSpans.push(match) - 1;
    return `\uE000MATH${idx}\uE001`;
  });

  // Special letters like \o{}, {\o}, \O{}, \aa, \ae, \ss
  text = text
    .replace(/\{\\o\}|\\o\{\}|\\o(?![a-zA-Z])/g, 'ø')
    .replace(/\{\\O\}|\\O\{\}|\\O(?![a-zA-Z])/g, 'Ø')
    .replace(/\{\\aa\}|\\aa\{\}/g, 'å')
    .replace(/\{\\AA\}|\\AA\{\}/g, 'Å')
    .replace(/\{\\ae\}|\\ae\{\}/g, 'æ')
    .replace(/\{\\AE\}|\\AE\{\}/g, 'Æ')
    .replace(/\{\\ss\}|\\ss\{\}/g, 'ß')
    .replace(/\{\\l\}|\\l\{\}/g, 'ł')
    .replace(/\{\\L\}|\\L\{\}/g, 'Ł');

  // Accents like {\"a}, \"{a}, \"a, {\'e}, \c{c}, \v{s}
  text = text.replace(
    /\{\\(["'`^~cv])\{?([a-zA-Z])\}?\}|\\(["'`^~])\{?([a-zA-Z])\}?|\\([cv])\{([a-zA-Z])\}/g,
    (match, a1, l1, a2, l2, a3, l3) => {
      const accent = a1 ?? a2 ?? a3;
      const letter = l1 ?? l2 ?? l3;
      return DIACRITIC_MAP[accent]?.[letter] ?? match;
    }
  );

  // Escaped punctuation and dashes
  text = text
    .replace(/\\&/g, '&')
    .replace(/\\%/g, '%')
    .replace(/\\_/g, '_')
    .replace(/---/g, '—')
    .replace(/--/g, '–');

  // Strip remaining BibTeX grouping braces
  text = text.replace(/[{}]/g, '');

  // Collapse whitespace
  text = text.replace(/\s+/g, ' ').trim();

  // Restore preserved math segments
  return text.replace(/\uE000MATH(\d+)\uE001/g, (_m, idx: string) => mathSpans[Number(idx)]);
}

function normalizeName(raw: string): string {
  const clean = decodeLatex(raw);
  if (!clean) return '';
  if (clean.includes(',')) {
    const [last, ...rest] = clean.split(',').map((s) => s.trim());
    const first = rest.join(' ').trim();
    return first ? `${first} ${last}` : last;
  }
  return clean;
}

function splitNames(raw: string): string[] {
  if (!raw.trim()) return [];
  return raw
    .split(/\s+and\s+/i)
    .map(normalizeName)
    .filter(Boolean);
}

function normalizeDoiUrl(raw: string): string {
  const clean = raw.trim();
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean)) return clean;
  return `https://doi.org/${clean}`;
}

export function formatAuthors(authors: string[]): string {
  if (authors.length === 0) return '';
  if (authors.length === 1) return authors[0];
  if (authors.length === 2) return `${authors[0]} and ${authors[1]}`;
  return `${authors.slice(0, -1).join(', ')}, and ${authors[authors.length - 1]}`;
}

function lineAt(source: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < source.length; i++) {
    if (source[i] === '\n') line++;
  }
  return line;
}

/** Parse a BibTeX source string into structured entries and actionable diagnostics. */
export function parseBibtexWithDiagnostics(source: string): {
  entries: BibEntry[];
  diagnostics: BibDiagnostic[];
} {
  const entries: BibEntry[] = [];
  const diagnostics: BibDiagnostic[] = [];
  const seenKeys = new Map<string, number>();
  const len = source.length;
  let i = 0;

  while (i < len) {
    const at = source.indexOf('@', i);
    if (at === -1) break;

    // Skip comment lines starting with %
    const lineStart = source.lastIndexOf('\n', at) + 1;
    if (source.slice(lineStart, at).includes('%')) {
      i = at + 1;
      continue;
    }

    const entryLine = lineAt(source, at);
    let pos = at + 1;
    while (pos < len && /[a-zA-Z]/.test(source[pos])) pos++;
    const type = source.slice(at + 1, pos).toLowerCase();

    while (pos < len && /\s/.test(source[pos])) pos++;
    if (source[pos] !== '{' && source[pos] !== '(') {
      i = pos + 1;
      continue;
    }

    const openChar = source[pos];
    const closeChar = openChar === '{' ? '}' : ')';
    const bodyStart = pos + 1;
    let depth = 1;
    pos++;
    while (pos < len && depth > 0) {
      if (source[pos] === openChar) depth++;
      else if (source[pos] === closeChar) depth--;
      pos++;
    }

    if (depth !== 0) {
      const previewComma = source.indexOf(',', bodyStart);
      const maybeKey =
        previewComma !== -1 ? source.slice(bodyStart, previewComma).trim() : undefined;
      diagnostics.push({
        line: entryLine,
        key: maybeKey || undefined,
        message: `Unclosed @${type} entry (missing closing "${closeChar}")`
      });
      break;
    }

    const raw = source.slice(at, pos).trim();
    const body = source.slice(bodyStart, pos - 1);
    i = pos;

    if (type === 'comment' || type === 'preamble' || type === 'string') {
      continue;
    }

    const comma = body.indexOf(',');
    if (comma === -1) {
      diagnostics.push({
        line: entryLine,
        message: `Missing comma after citation key in @${type} entry`
      });
      continue;
    }

    const key = body.slice(0, comma).trim();
    if (!key) {
      diagnostics.push({
        line: entryLine,
        message: `Empty citation key in @${type} entry`
      });
      continue;
    }

    const prevLine = seenKeys.get(key);
    if (prevLine !== undefined) {
      diagnostics.push({
        line: entryLine,
        key,
        message: `Duplicate citation key "${key}" (first defined on line ${prevLine})`
      });
    } else {
      seenKeys.set(key, entryLine);
    }

    const fieldsStartOffset = bodyStart + comma + 1;
    const fields = parseFields(
      body.slice(comma + 1),
      source,
      fieldsStartOffset,
      key,
      diagnostics
    );

    const yearMatch = (fields.year ?? '').match(/\d{4}/);
    const year = yearMatch ? Number(yearMatch[0]) : null;
    const doi = normalizeDoiUrl(fields.doi ?? '');
    const urlLink = (fields.url_link ?? fields.url ?? '').trim();
    const urlPaper = (fields.url_paper ?? '').trim();
    const urlSlides = (fields.url_slides ?? '').trim();

    const venue = decodeLatex(
      fields.journal ?? fields.booktitle ?? fields.school ?? ''
    );

    entries.push({
      key,
      type,
      title: decodeLatex(fields.title ?? ''),
      authors: splitNames(fields.author ?? ''),
      editors: splitNames(fields.editor ?? ''),
      year,
      month: decodeLatex(fields.month ?? ''),
      venue,
      volume: decodeLatex(fields.volume ?? ''),
      number: decodeLatex(fields.number ?? ''),
      pages: decodeLatex(fields.pages ?? ''),
      publisher: decodeLatex(fields.publisher ?? ''),
      series: decodeLatex(fields.series ?? ''),
      address: decodeLatex(fields.address ?? fields.location ?? ''),
      note: decodeLatex(fields.note ?? ''),
      abstract: decodeLatex(fields.abstract ?? ''),
      doi,
      urlPaper,
      urlLink: urlLink && urlLink !== doi ? urlLink : '',
      urlSlides,
      raw
    });
  }

  return { entries, diagnostics };
}

/** Parse a BibTeX source string into structured entries. */
export function parseBibtex(source: string): BibEntry[] {
  return parseBibtexWithDiagnostics(source).entries;
}

function parseFields(
  input: string,
  fullSource: string,
  baseOffset: number,
  entryKey: string,
  diagnostics: BibDiagnostic[]
): Record<string, string> {
  const fields: Record<string, string> = {};
  const len = input.length;
  let i = 0;

  while (i < len) {
    while (i < len && /[\s,]/.test(input[i])) i++;
    if (i >= len) break;

    const nameStart = i;
    while (i < len && /[a-zA-Z0-9_-]/.test(input[i])) i++;
    const name = input.slice(nameStart, i).toLowerCase();
    if (!name) {
      diagnostics.push({
        line: lineAt(fullSource, baseOffset + nameStart),
        key: entryKey,
        message: `Unexpected character "${input[nameStart]}" in field list`
      });
      i++;
      continue;
    }

    while (i < len && /\s/.test(input[i])) i++;
    if (input[i] !== '=') {
      diagnostics.push({
        line: lineAt(fullSource, baseOffset + nameStart),
        key: entryKey,
        message: `Expected "=" after field "${name}"`
      });
      while (i < len && input[i] !== ',') i++;
      continue;
    }
    i++; // skip '='

    while (i < len && /\s/.test(input[i])) i++;
    if (i >= len) break;

    let value = '';
    if (input[i] === '{') {
      const valStart = i + 1;
      const braceStart = i;
      let depth = 1;
      i++;
      while (i < len && depth > 0) {
        if (input[i] === '{') depth++;
        else if (input[i] === '}') depth--;
        i++;
      }
      if (depth !== 0) {
        diagnostics.push({
          line: lineAt(fullSource, baseOffset + braceStart),
          key: entryKey,
          message: `Unclosed "{" in field "${name}"`
        });
      }
      value = input.slice(valStart, depth === 0 ? i - 1 : i);
    } else if (input[i] === '"') {
      const valStart = i + 1;
      const quoteStart = i;
      i++;
      while (i < len) {
        if (input[i] === '"' && input[i - 1] !== '\\') break;
        i++;
      }
      if (i >= len) {
        diagnostics.push({
          line: lineAt(fullSource, baseOffset + quoteStart),
          key: entryKey,
          message: `Unclosed quote in field "${name}"`
        });
      }
      value = input.slice(valStart, i);
      if (input[i] === '"') i++;
    } else {
      const valStart = i;
      while (i < len && input[i] !== ',' && input[i] !== '\n') i++;
      value = input.slice(valStart, i);
    }

    fields[name] = value.trim();
  }

  return fields;
}
