import rawExperiments from '#content/experiments.yml';
import rawNews from '#content/news.yml';
import rawPapers from '#content/papers.bib';
import rawPeople from '#content/people.yml';
import rawSeminars from '#content/seminars.yml';
import type { BibEntry } from './bibtex.ts';
import { renderInlineMarkdown, renderMarkdown } from './markdown.ts';
import { assetPath, sitePath } from './site-config.ts';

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

function parseDateValue(raw: unknown): { iso: string; timestamp: number; hasTime: boolean } {
  if (raw instanceof Date) {
    return {
      iso: raw.toISOString(),
      timestamp: raw.getTime(),
      hasTime: raw.getUTCHours() !== 0 || raw.getUTCMinutes() !== 0
    };
  }
  const str = String(raw ?? '').trim();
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

function formatDate(raw: unknown, includeTime = false): { timestamp: number; formatted: string; iso: string } {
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

interface RawNews {
  date?: string | Date;
  text?: string;
  url?: string | null;
}

export const allNews: NewsItem[] = (rawNews as RawNews[])
  .map((item) => {
    const { timestamp, formatted, iso } = formatDate(item.date, false);
    const rawUrl = (item.url ?? '').trim();
    const isExternal = /^https?:\/\//i.test(rawUrl);
    return {
      date: iso,
      timestamp,
      formattedDate: formatted,
      html: renderMarkdown(item.text),
      url: rawUrl ? (isExternal ? rawUrl : sitePath(rawUrl.endsWith('/') ? rawUrl : `${rawUrl}/`)) : '',
      isExternal
    };
  })
  .sort((a, b) => b.timestamp - a.timestamp);

export const latestNews: NewsItem[] = allNews.slice(0, 3);

interface RawSeminar {
  date?: string | Date;
  author?: string;
  title?: string;
  location?: string;
  url?: string | null;
  abstract?: string | null;
}

export const allSeminars: SeminarItem[] = (rawSeminars as RawSeminar[])
  .map((item) => {
    const { timestamp, formatted, iso } = formatDate(item.date, true);
    return {
      date: iso,
      timestamp,
      formattedDate: formatted,
      author: (item.author ?? '').trim(),
      titleHtml: renderInlineMarkdown(item.title),
      locationHtml: renderInlineMarkdown(item.location),
      slidesUrl: resolveMaybeAsset(item.url),
      abstractHtml: renderMarkdown(item.abstract)
    };
  })
  .sort((a, b) => a.timestamp - b.timestamp);

interface RawPerson {
  name?: string;
  lastname?: string;
  affiliation?: string;
  img?: string;
  url?: string | null;
  role?: string;
}

const parsedPeople: PersonItem[] = (rawPeople as RawPerson[]).map((p) => {
  const name = (p.name ?? '').trim();
  const lastname = (p.lastname ?? '').trim();
  return {
    name,
    lastname,
    fullName: `${name} ${lastname}`.trim(),
    affiliation: (p.affiliation ?? '').trim(),
    img: assetPath(p.img ?? 'assets/images/emptyset.png'),
    url: (p.url ?? '').trim(),
    role: (p.role ?? 'none').trim()
  };
});

const byLastName = (a: PersonItem, b: PersonItem) =>
  a.lastname.localeCompare(b.lastname, 'en', { sensitivity: 'base' });

export const allPeople: PersonItem[] = [
  ...parsedPeople.filter((p) => p.role !== 'none').sort(byLastName),
  ...parsedPeople.filter((p) => p.role === 'none').sort(byLastName)
];

interface RawExperiment {
  name?: string;
  date?: string | Date;
  authors?: string;
  directory?: string | null;
  slides?: string | null;
  paper?: string | null;
  more_url?: string | null;
  description?: string | null;
}

export const allExperiments: ExperimentItem[] = (rawExperiments as RawExperiment[])
  .map((item) => {
    const { timestamp, iso } = formatDate(item.date, false);
    return {
      name: (item.name ?? '').trim(),
      date: iso,
      timestamp,
      authors: (item.authors ?? '').trim(),
      slides: resolveMaybeAsset(item.slides),
      paper: resolveMaybeAsset(item.paper),
      directory: resolveMaybeAsset(item.directory),
      moreUrl: resolveMaybeAsset(item.more_url),
      descriptionHtml: renderMarkdown(item.description)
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
