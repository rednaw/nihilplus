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

const DIACRITIC_MAP: Record<string, Record<string, string>> = {
  '"': { a: 'ä', e: 'ë', i: 'ï', o: 'ö', u: 'ü', y: 'ÿ', A: 'Ä', E: 'Ë', I: 'Ï', O: 'Ö', U: 'Ü' },
  "'": { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú', y: 'ý', c: 'ć', n: 'ń', s: 'ś', z: 'ź', A: 'Á', E: 'É', I: 'Í', O: 'Ó', U: 'Ú' },
  '`': { a: 'à', e: 'è', i: 'ì', o: 'ò', u: 'ù', A: 'À', E: 'È', I: 'Ì', O: 'Ò', U: 'Ù' },
  '^': { a: 'â', e: 'ê', i: 'î', o: 'ô', u: 'û', A: 'Â', E: 'Ê', I: 'Î', O: 'Ô', U: 'Û' },
  '~': { a: 'ã', n: 'ñ', o: 'õ', A: 'Ã', N: 'Ñ', O: 'Õ' },
  c: { c: 'ç', C: 'Ç' },
  v: { c: 'č', s: 'š', z: 'ž', C: 'Č', S: 'Š', Z: 'Ž' }
};

export function decodeLatex(input: string): string {
  let text = input.trim();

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
  return text.replace(/\s+/g, ' ').trim();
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

/** Parse a BibTeX source string into structured entries. */
export function parseBibtex(source: string): BibEntry[] {
  const entries: BibEntry[] = [];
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

    if (depth !== 0) break;
    const raw = source.slice(at, pos).trim();
    const body = source.slice(bodyStart, pos - 1);
    i = pos;

    if (type === 'comment' || type === 'preamble' || type === 'string') {
      continue;
    }

    const comma = body.indexOf(',');
    if (comma === -1) continue;

    const key = body.slice(0, comma).trim();
    const fields = parseFields(body.slice(comma + 1));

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

  return entries;
}

function parseFields(input: string): Record<string, string> {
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
      i++;
      continue;
    }

    while (i < len && /\s/.test(input[i])) i++;
    if (input[i] !== '=') {
      while (i < len && input[i] !== ',') i++;
      continue;
    }
    i++; // skip '='

    while (i < len && /\s/.test(input[i])) i++;
    if (i >= len) break;

    let value = '';
    if (input[i] === '{') {
      const valStart = i + 1;
      let depth = 1;
      i++;
      while (i < len && depth > 0) {
        if (input[i] === '{') depth++;
        else if (input[i] === '}') depth--;
        i++;
      }
      value = input.slice(valStart, i - 1);
    } else if (input[i] === '"') {
      const valStart = i + 1;
      i++;
      while (i < len) {
        if (input[i] === '"' && input[i - 1] !== '\\') break;
        i++;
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
