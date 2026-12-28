import rawContactDoc from '#content/pages/contact.md';
import rawExperimentsDoc from '#content/pages/experiments.md';
import rawHomeDoc from '#content/pages/home.md';
import rawPeopleDoc from '#content/pages/people.md';
import rawPublicationsDoc from '#content/pages/publications.md';
import rawSeminarDoc from '#content/pages/seminar.md';
import rawPapers from '#content/papers.bib';
import type { PublicationEntry } from './bibtex.ts';
import type { CompiledMarkdownDocument } from './frontmatter.ts';
import { assetPath, sitePath } from './site-config.ts';

const rawNewsDocs = import.meta.glob<CompiledMarkdownDocument>('../content/news/*.md', {
  eager: true,
  import: 'default'
});
const rawSeminarDocs = import.meta.glob<CompiledMarkdownDocument>('../content/seminars/*.md', {
  eager: true,
  import: 'default'
});
const rawPeopleDocs = import.meta.glob<CompiledMarkdownDocument>('../content/people/*.md', {
  eager: true,
  import: 'default'
});
const rawExperimentDocs = import.meta.glob<CompiledMarkdownDocument>(
  '../content/experiments/*.md',
  {
    eager: true,
    import: 'default'
  }
);
const rawWorkshopDocs = import.meta.glob<CompiledMarkdownDocument>('../content/workshops/*.md', {
  eager: true,
  import: 'default'
});

export type SponsorVariant = 'none' | 'research' | 'workshop';
export type PersonRole = 'main' | 'collaborator' | 'alumni';
export type ScheduleRowKind = 'talk' | 'break' | 'session' | 'other';

export interface PageIntroContent {
  heading: string;
  bodyHtml: string;
}

export interface MailingListInfo {
  heading: string;
  email: string;
  name: string;
  subscribeHref: string;
  unsubscribeHref: string;
}

export interface SeminarPageContent extends PageIntroContent {
  mailingList: MailingListInfo | null;
}

export interface ContactPageContent {
  heading: string;
  subtitle: string;
  columnsHtml: string[];
  bodyHtml: string;
  mailingList: MailingListInfo | null;
}

export interface NewsItem {
  slug: string;
  date: string;
  timestamp: number;
  formattedDate: string;
  title: string;
  titleHtml: string;
  bodyHtml: string;
  url: string;
  isExternal: boolean;
}

export interface SeminarItem {
  slug: string;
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
  slug: string;
  name: string;
  lastname: string;
  fullName: string;
  affiliation: string;
  img: string;
  url: string;
  email: string;
  role: PersonRole;
}

export interface EmbedItem {
  title: string;
  url: string;
  height: number;
}

export interface ExperimentItem {
  slug: string;
  name: string;
  date: string;
  timestamp: number;
  authors: string;
  slides: string;
  paper: string;
  directory: string;
  summaryHtml: string;
  moreUrl: string;
  moreIsExternal: boolean;
  hasSubpage: boolean;
  pageTitle: string;
  contactName: string;
  contactEmail: string;
  sponsors: SponsorVariant;
  embeds: EmbedItem[];
  bodyHtml: string;
}

export interface WorkshopScheduleRow {
  time: string;
  kind: ScheduleRowKind;
  speaker: string;
  title: string;
  text: string;
  linkUrl: string;
  linkLabel: string;
}

export interface WorkshopScheduleDay {
  key: string;
  label: string;
  shortLabel: string;
  heading: string;
  rows: WorkshopScheduleRow[];
}

export interface WorkshopItem {
  slug: string;
  title: string;
  heading: string;
  navLabel: string;
  date: string;
  timestamp: number;
  dateLabel: string;
  locationHtml: string;
  zoomUrl: string;
  registrationUrl: string;
  registrationNoteHtml: string;
  posterUrl: string;
  contactName: string;
  contactEmail: string;
  sponsors: SponsorVariant;
  days: WorkshopScheduleDay[];
  bodyHtml: string;
}

export interface PublicationGroup {
  year: number | null;
  label: string;
  entries: PublicationEntry[];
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

const ROLE_ORDER: Record<PersonRole, number> = {
  main: 0,
  collaborator: 1,
  alumni: 2
};

function slugFromPath(filePath: string): string {
  const base = filePath.split(/[/\\]/).pop() ?? filePath;
  return base.replace(/\.md$/i, '');
}

function asString(value: unknown): string {
  return value === undefined || value === null ? '' : String(value).trim();
}

function unknownValue(filePath: string, field: string, value: string, allowed: string): never {
  throw new Error(`${filePath}: unknown ${field} "${value}". Expected ${allowed}.`);
}

export function asSponsorVariant(value: unknown, filePath: string): SponsorVariant {
  const v = asString(value).toLowerCase();
  if (!v || v === 'none') return 'none';
  if (v === 'research' || v === 'workshop') return v;
  unknownValue(filePath, 'sponsors', asString(value), 'none, research, or workshop');
}

export function asPersonRole(value: unknown, filePath: string): PersonRole {
  const v = asString(value).toLowerCase();
  if (v === 'main' || v === 'collaborator' || v === 'alumni') return v;
  unknownValue(filePath, 'role', asString(value) || '(missing)', 'main, collaborator, or alumni');
}

export function asRowKind(value: unknown, filePath: string): ScheduleRowKind {
  const v = asString(value).toLowerCase();
  if (v === 'talk' || v === 'break' || v === 'session' || v === 'other') return v;
  unknownValue(filePath, 'schedule row kind', asString(value) || '(missing)', 'talk, break, session, or other');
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
  if (/^(?:\.?\/)?assets[/\\]/i.test(v)) return assetPath(v);
  return sitePath(v.endsWith('/') ? v : `/${v.replace(/^\/+/, '')}/`);
}

function parseEmbeds(raw: unknown): EmbedItem[] {
  if (!Array.isArray(raw)) return [];
  const embeds: EmbedItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const url = asString(obj.url);
    if (!url) continue;
    const heightNum = Number(obj.height);
    embeds.push({
      title: asString(obj.title) || 'Embedded content',
      url,
      height: Number.isFinite(heightNum) && heightNum > 0 ? heightNum : 400
    });
  }
  return embeds;
}

function parseWorkshopDays(raw: unknown, filePath: string): WorkshopScheduleDay[] {
  if (!Array.isArray(raw)) return [];
  const days: WorkshopScheduleDay[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const label = asString(obj.label) || `Day ${i + 1}`;
    const shortLabel = asString(obj.short_label) || label.slice(0, 3).toUpperCase();
    const heading = asString(obj.heading);
    const rawRows = Array.isArray(obj.rows) ? obj.rows : [];
    const rows: WorkshopScheduleRow[] = [];
    for (const r of rawRows) {
      if (!r || typeof r !== 'object') continue;
      const row = r as Record<string, unknown>;
      rows.push({
        time: asString(row.time),
        kind: asRowKind(row.kind, filePath),
        speaker: asString(row.speaker),
        title: asString(row.title),
        text: asString(row.text),
        linkUrl: resolveMaybeAsset(asString(row.link_url)),
        linkLabel: asString(row.link_label)
      });
    }
    days.push({
      key: `day-${i}-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      label,
      shortLabel,
      heading,
      rows
    });
  }
  return days;
}

function parseMailingList(data: Record<string, unknown>): MailingListInfo | null {
  const email = asString(data.mailing_list_email);
  if (!email) return null;
  const heading = asString(data.mailing_list_heading) || 'Mailing list:';
  const name = asString(data.mailing_list_name) || 'the seminar';
  const subBody = `I would like to subscribe to the mailing list of the ${name}.`;
  const unsubBody = `I would like to unsubscribe the mailing list of the ${name}.`;
  return {
    heading,
    email,
    name,
    subscribeHref: `mailto:${email}?subject=${encodeURIComponent('Subscribe to the mailing list.')}&body=${encodeURIComponent(subBody)}`,
    unsubscribeHref: `mailto:${email}?subject=${encodeURIComponent('Unsubscribe the mailing list.')}&body=${encodeURIComponent(unsubBody)}`
  };
}

export const homePage: PageIntroContent = {
  heading: asString(rawHomeDoc.data.heading),
  bodyHtml: rawHomeDoc.bodyHtml
};

export const seminarPage: SeminarPageContent = {
  heading: asString(rawSeminarDoc.data.heading),
  bodyHtml: rawSeminarDoc.bodyHtml,
  mailingList: parseMailingList(rawSeminarDoc.data)
};

export const peoplePage: PageIntroContent = {
  heading: asString(rawPeopleDoc.data.heading),
  bodyHtml: rawPeopleDoc.bodyHtml
};

export const experimentsPage: PageIntroContent = {
  heading: asString(rawExperimentsDoc.data.heading),
  bodyHtml: rawExperimentsDoc.bodyHtml
};

export const publicationsPage: PageIntroContent = {
  heading: asString(rawPublicationsDoc.data.heading),
  bodyHtml: rawPublicationsDoc.bodyHtml
};

export const contactPage: ContactPageContent = {
  heading: asString(rawContactDoc.data.heading),
  subtitle: asString(rawContactDoc.data.subtitle),
  columnsHtml: rawContactDoc.columnsHtml ?? [],
  bodyHtml: rawContactDoc.bodyHtml,
  mailingList: parseMailingList(rawContactDoc.data)
};

export const allNews: NewsItem[] = Object.entries(rawNewsDocs)
  .map(([filePath, { data, titleHtml, bodyHtml }]) => {
    const { timestamp, formatted, iso } = formatDate(data.date, false);
    const rawUrl = asString(data.url);
    const isExternal = /^https?:\/\//i.test(rawUrl);
    return {
      slug: slugFromPath(filePath),
      date: iso,
      timestamp,
      formattedDate: formatted,
      title: asString(data.title),
      titleHtml,
      bodyHtml,
      url: resolveMaybeAsset(rawUrl),
      isExternal
    };
  })
  .sort((a, b) => b.timestamp - a.timestamp);

export const latestNews: NewsItem[] = allNews.slice(0, 3);

export const allSeminars: SeminarItem[] = Object.entries(rawSeminarDocs)
  .map(([filePath, { data, bodyHtml, titleHtml, locationHtml }]) => {
    const { timestamp, formatted, iso } = formatDate(data.date, true);
    return {
      slug: slugFromPath(filePath),
      date: iso,
      timestamp,
      formattedDate: formatted,
      author: asString(data.author),
      titleHtml,
      locationHtml,
      slidesUrl: resolveMaybeAsset(asString(data.slides)),
      abstractHtml: bodyHtml
    };
  })
  .sort((a, b) => a.timestamp - b.timestamp);

const byLastName = (a: PersonItem, b: PersonItem) =>
  a.lastname.localeCompare(b.lastname, 'en', { sensitivity: 'base' });

export const allPeople: PersonItem[] = Object.entries(rawPeopleDocs)
  .map(([filePath, { data }]) => {
    const name = asString(data.name);
    const lastname = asString(data.lastname);
    const img = asString(data.img) || 'assets/images/emptyset.png';
    return {
      slug: slugFromPath(filePath),
      name,
      lastname,
      fullName: `${name} ${lastname}`.trim(),
      affiliation: asString(data.affiliation),
      img: assetPath(img),
      url: asString(data.url),
      email: asString(data.email),
      role: asPersonRole(data.role, filePath)
    };
  })
  .sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role] || byLastName(a, b));

export const allExperiments: ExperimentItem[] = Object.entries(rawExperimentDocs)
  .map(([filePath, { data, bodyHtml, summaryHtml }]) => {
    const slug = slugFromPath(filePath);
    const { timestamp, iso } = formatDate(data.date, false);
    const name = asString(data.name);
    const embeds = parseEmbeds(data.embeds);
    const hasSubpage = Boolean(bodyHtml || embeds.length > 0);
    const externalMore = asString(data.more_url);
    const moreUrl = hasSubpage ? sitePath(`/exps/${slug}/`) : resolveMaybeAsset(externalMore);
    const moreIsExternal = !hasSubpage && /^https?:\/\//i.test(externalMore);
    return {
      slug,
      name,
      date: iso,
      timestamp,
      authors: asString(data.authors),
      slides: resolveMaybeAsset(asString(data.slides)),
      paper: resolveMaybeAsset(asString(data.paper)),
      directory: resolveMaybeAsset(asString(data.directory)),
      summaryHtml,
      moreUrl,
      moreIsExternal,
      hasSubpage,
      pageTitle: asString(data.page_title) || name,
      contactName: asString(data.contact_name),
      contactEmail: asString(data.contact_email),
      sponsors: asSponsorVariant(data.sponsors, filePath),
      embeds,
      bodyHtml
    };
  })
  .sort((a, b) => b.timestamp - a.timestamp);

export const experimentPages: ExperimentItem[] = allExperiments.filter((exp) => exp.hasSubpage);

export function getExperimentBySlug(slug: string): ExperimentItem | undefined {
  return experimentPages.find((exp) => exp.slug === slug);
}

export const allWorkshops: WorkshopItem[] = Object.entries(rawWorkshopDocs)
  .map(([filePath, { data, bodyHtml, locationHtml, registrationNoteHtml }]) => {
    const slug = slugFromPath(filePath);
    const { timestamp, formatted, iso } = formatDate(data.date, false);
    const title = asString(data.title);
    return {
      slug,
      title,
      heading: asString(data.heading) || title,
      navLabel: asString(data.nav_label) || title,
      date: iso,
      timestamp,
      dateLabel: asString(data.date_label) || formatted,
      locationHtml,
      zoomUrl: asString(data.zoom_url),
      registrationUrl: asString(data.registration_url),
      registrationNoteHtml,
      posterUrl: resolveMaybeAsset(asString(data.poster)),
      contactName: asString(data.contact_name),
      contactEmail: asString(data.contact_email),
      sponsors: asSponsorVariant(data.sponsors, filePath),
      days: parseWorkshopDays(data.days, filePath),
      bodyHtml
    };
  })
  .sort((a, b) => b.timestamp - a.timestamp);

export function getWorkshopBySlug(slug: string): WorkshopItem | undefined {
  return allWorkshops.find((w) => w.slug === slug);
}

export const allPublications: PublicationEntry[] = rawPapers;

export const publicationsByYear: PublicationGroup[] = (() => {
  const map = new Map<number | null, PublicationEntry[]>();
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
