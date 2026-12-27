import rawPapers from '#content/papers.bib';
import type { BibEntry } from './bibtex.ts';
import type { MarkdownDocument } from './frontmatter.ts';
import { renderInlineMarkdown, renderMarkdown } from './markdown.ts';
import { assetPath, sitePath } from './site-config.ts';

const rawNewsDocs = Object.values(
  import.meta.glob<MarkdownDocument>('../content/news/*.md', { eager: true, import: 'default' })
);
const rawSeminarDocs = Object.values(
  import.meta.glob<MarkdownDocument>('../content/seminars/*.md', { eager: true, import: 'default' })
);
const rawPeopleDocs = Object.values(
  import.meta.glob<MarkdownDocument>('../content/people/*.md', { eager: true, import: 'default' })
);
const rawExperimentDocs = Object.values(
  import.meta.glob<MarkdownDocument>('../content/experiments/*.md', {
    eager: true,
    import: 'default'
  })
);

export interface NewsItem {
  date: string;
  timestamp: number;
  formattedDate: string;
  html: string;
  url: string;
  isExternal: boolean;
}

export interface SeminarItem {
  date: string;
  timestamp: number;
  formattedDate: string;
  author: string;
  titleHtml: string;
  locationHtml: string;
  slidesUrl: string;
  abstractHtml: string;
}

export interface PersonItem {
  name: string;
  lastname: string;
  fullName: string;
  affiliation: string;
  img: string;
  url: string;
  role: string;
}

export interface ExperimentItem {
  name: string;
  date: string;
  timestamp: number;
  authors: string;
  slides: string;
  paper: string;
  directory: string;
  moreUrl: string;
  descriptionHtml: string;
}

export interface PublicationGroup {
  year: number | null;
  label: string;
  entries: BibEntry[];
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
];

function asString(value: unknown): string {
  return value === undefined || value === null ? '' : String(value).trim();
}

function parseDateValue(raw: unknown): { iso: string; timestamp: number; hasTime: boolean } {
  if (raw instanceof Date) {
    return {
      iso: raw.toISOString(),
      timestamp: raw.getTime(),
      hasTime: raw.getUTCHours() !== 0 || raw.getUTCMinutes() !== 0
    };
  }
  const str = asString(raw);
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/);
  if (!match) {
    return { iso: str, timestamp: 0, hasTime: false };
  }
  const [, y, m, d, hh, mm] = match;
  const hasTime = Boolean(hh && mm);
  const ts = Date.UTC(
    Number(y),
    Number(m) - 1,
    Number(d),
    hasTime ? Number(hh) : 0,
    hasTime ? Number(mm) : 0
  );
  return { iso: str, timestamp: ts, hasTime };
}

function formatDate(
  raw: unknown,
  includeTime = false
): { timestamp: number; formatted: string; iso: string } {
  const { iso, timestamp, hasTime } = parseDateValue(raw);
  if (!timestamp) return { timestamp: 0, formatted: iso, iso };
  const d = new Date(timestamp);
  const day = d.getUTCDate();
  const month = MONTHS[d.getUTCMonth()];
  const year = d.getUTCFullYear();
  if (includeTime) {
    const hh = String(hasTime ? d.getUTCHours() : 0).padStart(2, '0');
    const mm = String(hasTime ? d.getUTCMinutes() : 0).padStart(2, '0');
    return { timestamp, formatted: `${day} ${month} ${year} ${hh}:${mm}`, iso };
  }
  return { timestamp, formatted: `${day} ${month} ${year}`, iso };
}

function resolveMaybeAsset(raw: string | null | undefined): string {
  const v = (raw ?? '').trim();
  if (!v) return '';
  if (/^(https?:\/\/|mailto:)/i.test(v)) return v;
  if (v.startsWith('assets/') || v.startsWith('assets\\')) return assetPath(v);
  return sitePath(v.endsWith('/') ? v : `/${v.replace(/^\/+/, '')}/`);
}

export const allNews: NewsItem[] = rawNewsDocs
  .map(({ data, body }) => {
    const { timestamp, formatted, iso } = formatDate(data.date, false);
    const rawUrl = asString(data.url);
    const isExternal = /^https?:\/\//i.test(rawUrl);
    return {
      date: iso,
      timestamp,
      formattedDate: formatted,
      html: renderMarkdown(body),
      url: rawUrl
        ? isExternal
          ? rawUrl
          : sitePath(rawUrl.endsWith('/') ? rawUrl : `${rawUrl}/`)
        : '',
      isExternal
    };
  })
  .sort((a, b) => b.timestamp - a.timestamp);

export const latestNews: NewsItem[] = allNews.slice(0, 3);

export const allSeminars: SeminarItem[] = rawSeminarDocs
  .map(({ data, body }) => {
    const { timestamp, formatted, iso } = formatDate(data.date, true);
    return {
      date: iso,
      timestamp,
      formattedDate: formatted,
      author: asString(data.author),
      titleHtml: renderInlineMarkdown(asString(data.title)),
      locationHtml: renderInlineMarkdown(asString(data.location)),
      slidesUrl: resolveMaybeAsset(asString(data.url)),
      abstractHtml: renderMarkdown(body)
    };
  })
  .sort((a, b) => a.timestamp - b.timestamp);

const parsedPeople: PersonItem[] = rawPeopleDocs.map(({ data }) => {
  const name = asString(data.name);
  const lastname = asString(data.lastname);
  const img = asString(data.img) || 'assets/images/emptyset.png';
  const role = asString(data.role) || 'none';
  return {
    name,
    lastname,
    fullName: `${name} ${lastname}`.trim(),
    affiliation: asString(data.affiliation),
    img: assetPath(img),
    url: asString(data.url),
    role
  };
});

const byLastName = (a: PersonItem, b: PersonItem) =>
  a.lastname.localeCompare(b.lastname, 'en', { sensitivity: 'base' });

export const allPeople: PersonItem[] = [
  ...parsedPeople.filter((p) => p.role !== 'none').sort(byLastName),
  ...parsedPeople.filter((p) => p.role === 'none').sort(byLastName)
];

export const allExperiments: ExperimentItem[] = rawExperimentDocs
  .map(({ data, body }) => {
    const { timestamp, iso } = formatDate(data.date, false);
    return {
      name: asString(data.name),
      date: iso,
      timestamp,
      authors: asString(data.authors),
      slides: resolveMaybeAsset(asString(data.slides)),
      paper: resolveMaybeAsset(asString(data.paper)),
      directory: resolveMaybeAsset(asString(data.directory)),
      moreUrl: resolveMaybeAsset(asString(data.more_url)),
      descriptionHtml: renderMarkdown(body)
    };
  })
  .sort((a, b) => b.timestamp - a.timestamp);

export const allPublications: BibEntry[] = rawPapers;

export const publicationsByYear: PublicationGroup[] = (() => {
  const map = new Map<number | null, BibEntry[]>();
  for (const entry of allPublications) {
    const list = map.get(entry.year) ?? [];
    list.push(entry);
    map.set(entry.year, list);
  }
  return [...map.entries()]
    .sort(([a], [b]) => (b ?? -1) - (a ?? -1))
    .map(([year, entries]) => ({
      year,
      label: year ? String(year) : 'Other',
      entries
    }));
})();
