import rawContactDoc from '#content/pages/contact.md';
import rawExperimentsDoc from '#content/pages/experiments.md';
import rawWorkshopsDoc from '#content/pages/workshops.md';
import rawHomeDoc from '#content/pages/home.md';
import rawNewsPageDoc from '#content/pages/news.md';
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
  headingHtml: string;
  bodyHtml: string;
}

export interface MailingListInfo {
  heading: string;
  email: string;
  name: string;
  subscribeHref: string;
  unsubscribeHref: string;
}

export interface ContactPageContent {
  heading: string;
  headingHtml: string;
  subtitle: string;
  subtitleHtml: string;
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
  end: string;
  timestamp: number;
  formattedDate: string;
  author: string;
  title: string;
  titleHtml: string;
  locationHtml: string;
  slidesUrl: string;
  abstractHtml: string;
  hasSubpage: boolean;
  moreUrl: string;
  days: WorkshopScheduleDay[];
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
  titleHtml: string;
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
  nameHtml: string;
  pageTitle: string;
  pageTitleHtml: string;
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
  titleHtml: string;
  text: string;
  linkUrl: string;
  linkLabel: string;
}

export interface WorkshopScheduleDay {
  key: string;
  label: string;
  shortLabel: string;
  heading: string;
  headingHtml: string;
  rows: WorkshopScheduleRow[];
}

export interface WorkshopItem {
  slug: string;
  title: string;
  titleHtml: string;
  heading: string;
  headingHtml: string;
  hasSubpage: boolean;
  moreUrl: string;
  date: string;
  end: string;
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

export const SEMINAR_TIME_ZONE = 'Europe/Amsterdam';

function tzOffsetMs(instant: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }).formatToParts(new Date(instant));
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);
  const asUtc = Date.UTC(
    value('year'),
    value('month') - 1,
    value('day'),
    value('hour'),
    value('minute'),
    value('second')
  );
  return asUtc - instant;
}

function zonedLocalToUtcMs(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  timeZone: string
): number {
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute);
  const first = utcGuess - tzOffsetMs(utcGuess, timeZone);
  return utcGuess - tzOffsetMs(first, timeZone);
}

function parseDateValue(
  raw: unknown,
  timeZone?: string
): {
  iso: string;
  timestamp: number;
  hasTime: boolean;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
} {
  const empty = {
    iso: '',
    timestamp: 0,
    hasTime: false,
    year: 0,
    month: 0,
    day: 0,
    hour: 0,
    minute: 0
  };
  if (raw instanceof Date) {
    return {
      iso: raw.toISOString(),
      timestamp: raw.getTime(),
      hasTime: raw.getUTCHours() !== 0 || raw.getUTCMinutes() !== 0,
      year: raw.getUTCFullYear(),
      month: raw.getUTCMonth() + 1,
      day: raw.getUTCDate(),
      hour: raw.getUTCHours(),
      minute: raw.getUTCMinutes()
    };
  }
  const str = asString(raw);
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/);
  if (!match) {
    return { ...empty, iso: str };
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hasTime = Boolean(match[4] && match[5]);
  const hour = hasTime ? Number(match[4]) : 0;
  const minute = hasTime ? Number(match[5]) : 0;
  const timestamp = timeZone
    ? zonedLocalToUtcMs(year, month, day, hour, minute, timeZone)
    : Date.UTC(year, month - 1, day, hour, minute);
  return { iso: str, timestamp, hasTime, year, month, day, hour, minute };
}

export function formatDate(
  raw: unknown,
  includeTime = false,
  timeZone?: string
): { timestamp: number; formatted: string; iso: string } {
  const parsed = parseDateValue(raw, timeZone);
  if (!parsed.timestamp) return { timestamp: 0, formatted: parsed.iso, iso: parsed.iso };
  const month = MONTHS[parsed.month - 1];
  if (includeTime) {
    const hh = String(parsed.hasTime ? parsed.hour : 0).padStart(2, '0');
    const mm = String(parsed.hasTime ? parsed.minute : 0).padStart(2, '0');
    return {
      timestamp: parsed.timestamp,
      formatted: `${parsed.day} ${month} ${parsed.year} ${hh}:${mm}`,
      iso: parsed.iso
    };
  }
  return {
    timestamp: parsed.timestamp,
    formatted: `${parsed.day} ${month} ${parsed.year}`,
    iso: parsed.iso
  };
}

function resolveMaybeAsset(raw: string | null | undefined): string {
  const v = (raw ?? '').trim();
  if (!v) return '';
  if (/^(https?:\/\/|mailto:)/i.test(v)) return v;
  if (/^(?:\.?\/)?assets[/\\]/i.test(v)) return assetPath(v);
  return sitePath(v.endsWith('/') ? v : `/${v.replace(/^\/+/, '')}/`);
}

export function parseEmbeds(raw: unknown): EmbedItem[] {
  if (!Array.isArray(raw)) return [];
  const embeds: EmbedItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const url = asString(obj.url);
    if (!url) continue;
    const heightNum = Number(obj.height);
    const title = asString(obj.title) || 'Embedded content';
    embeds.push({
      title,
      titleHtml: asString(obj.titleHtml) || title,
      url,
      height: Number.isFinite(heightNum) && heightNum > 0 ? heightNum : 400
    });
  }
  return embeds;
}

export function parseWorkshopDays(raw: unknown, filePath: string): WorkshopScheduleDay[] {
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
        titleHtml: asString(row.titleHtml) || asString(row.title),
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
      headingHtml: asString(obj.headingHtml) || heading,
      rows
    });
  }
  return days;
}

export function parseMailingList(data: Record<string, unknown>): MailingListInfo | null {
  const email = asString(data.mailing_list_email);
  if (!email) return null;
  const heading = asString(data.mailing_list_heading) || 'Mailing list:';
  const name = asString(data.mailing_list_name) || 'the seminar';
  const subBody = `I would like to subscribe to the mailing list of the ${name}.`;
  const unsubBody = `I would like to unsubscribe from the mailing list of the ${name}.`;
  return {
    heading,
    email,
    name,
    subscribeHref: `mailto:${email}?subject=${encodeURIComponent('Subscribe to the mailing list.')}&body=${encodeURIComponent(subBody)}`,
    unsubscribeHref: `mailto:${email}?subject=${encodeURIComponent('Unsubscribe from the mailing list.')}&body=${encodeURIComponent(unsubBody)}`
  };
}

function calendarDateInZone(now: number, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date(now));
}

function formatEventWhen(
  startRaw: unknown,
  endRaw: unknown,
  timeZone = SEMINAR_TIME_ZONE
): { timestamp: number; formatted: string; iso: string; end: string } {
  const startParsed = parseDateValue(startRaw, timeZone);
  const start = formatDate(startRaw, startParsed.hasTime, timeZone);
  const endValue = asString(endRaw);
  if (!endValue) {
    return { timestamp: start.timestamp, formatted: start.formatted, iso: start.iso, end: '' };
  }
  const endParsed = parseDateValue(endRaw, timeZone);
  const end = formatDate(endRaw, startParsed.hasTime || endParsed.hasTime, timeZone);
  return {
    timestamp: start.timestamp,
    formatted:
      start.formatted && end.formatted ? `${start.formatted} – ${end.formatted}` : start.formatted,
    iso: start.iso,
    end: end.iso
  };
}

/**
 * Past after the end instant, or after the start when the end is missing.
 * A date-only deciding value stays current for that calendar day in Europe/Amsterdam.
 */
export function eventIsPast(start: unknown, end?: unknown, now = Date.now()): boolean {
  const deciding = asString(end) ? end : start;
  const parsed = parseDateValue(deciding, SEMINAR_TIME_ZONE);
  if (!parsed.year) return false;
  if (!parsed.hasTime) {
    const dateIso = `${parsed.year}-${String(parsed.month).padStart(2, '0')}-${String(parsed.day).padStart(2, '0')}`;
    return dateIso < calendarDateInZone(now, SEMINAR_TIME_ZONE);
  }
  return parsed.timestamp <= now;
}

export const homePage: PageIntroContent = {
  heading: asString(rawHomeDoc.data.heading),
  headingHtml: rawHomeDoc.headingHtml || asString(rawHomeDoc.data.heading),
  bodyHtml: rawHomeDoc.bodyHtml
};

export const newsPage: PageIntroContent = {
  heading: asString(rawNewsPageDoc.data.heading),
  headingHtml: rawNewsPageDoc.headingHtml || asString(rawNewsPageDoc.data.heading),
  bodyHtml: rawNewsPageDoc.bodyHtml
};

export const seminarPage: PageIntroContent = {
  heading: asString(rawSeminarDoc.data.heading),
  headingHtml: rawSeminarDoc.headingHtml || asString(rawSeminarDoc.data.heading),
  bodyHtml: rawSeminarDoc.bodyHtml
};

export const peoplePage: PageIntroContent = {
  heading: asString(rawPeopleDoc.data.heading),
  headingHtml: rawPeopleDoc.headingHtml || asString(rawPeopleDoc.data.heading),
  bodyHtml: rawPeopleDoc.bodyHtml
};

export const experimentsPage: PageIntroContent = {
  heading: asString(rawExperimentsDoc.data.heading),
  headingHtml: rawExperimentsDoc.headingHtml || asString(rawExperimentsDoc.data.heading),
  bodyHtml: rawExperimentsDoc.bodyHtml
};

export const workshopsPage: PageIntroContent = {
  heading: asString(rawWorkshopsDoc.data.heading),
  headingHtml: rawWorkshopsDoc.headingHtml || asString(rawWorkshopsDoc.data.heading),
  bodyHtml: rawWorkshopsDoc.bodyHtml
};

export const publicationsPage: PageIntroContent = {
  heading: asString(rawPublicationsDoc.data.heading),
  headingHtml: rawPublicationsDoc.headingHtml || asString(rawPublicationsDoc.data.heading),
  bodyHtml: rawPublicationsDoc.bodyHtml
};

export const contactPage: ContactPageContent = {
  heading: asString(rawContactDoc.data.heading),
  headingHtml: rawContactDoc.headingHtml || asString(rawContactDoc.data.heading),
  subtitle: asString(rawContactDoc.data.subtitle),
  subtitleHtml: rawContactDoc.subtitleHtml || asString(rawContactDoc.data.subtitle),
  columnsHtml: rawContactDoc.columnsHtml ?? [],
  bodyHtml: rawContactDoc.bodyHtml,
  mailingList: parseMailingList(rawContactDoc.data)
};

export function newsItemFromDoc(
  filePath: string,
  { data, titleHtml, bodyHtml }: CompiledMarkdownDocument
): NewsItem {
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
}

export const allNews: NewsItem[] = Object.entries(rawNewsDocs)
  .map(([filePath, doc]) => newsItemFromDoc(filePath, doc))
  .sort((a, b) => b.timestamp - a.timestamp);

export const latestNews: NewsItem[] = allNews.slice(0, 3);

export function seminarItemFromDoc(
  filePath: string,
  { data, bodyHtml, titleHtml, locationHtml }: CompiledMarkdownDocument
): SeminarItem {
  const slug = slugFromPath(filePath);
  const { timestamp, formatted, iso, end } = formatEventWhen(data.date, data.end);
  const days = parseWorkshopDays(data.days, filePath);
  const hasSubpage = Boolean(bodyHtml || days.length > 0);
  return {
    slug,
    date: iso,
    end,
    timestamp,
    formattedDate: formatted,
    author: asString(data.author),
    title: asString(data.title),
    titleHtml,
    locationHtml,
    slidesUrl: resolveMaybeAsset(asString(data.slides)),
    abstractHtml: bodyHtml,
    hasSubpage,
    moreUrl: hasSubpage ? sitePath(`/seminars/${slug}/`) : '',
    days
  };
}

export const allSeminars: SeminarItem[] = Object.entries(rawSeminarDocs)
  .map(([filePath, doc]) => seminarItemFromDoc(filePath, doc))
  .sort((a, b) => a.timestamp - b.timestamp);

export const seminarPages: SeminarItem[] = allSeminars.filter((seminar) => seminar.hasSubpage);

export function getSeminarBySlug(slug: string): SeminarItem | undefined {
  return seminarPages.find((seminar) => seminar.slug === slug);
}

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

export function experimentItemFromDoc(
  filePath: string,
  { data, bodyHtml, summaryHtml, nameHtml, pageTitleHtml }: CompiledMarkdownDocument
): ExperimentItem {
  const slug = slugFromPath(filePath);
  const { timestamp, iso } = formatDate(data.date, false);
  const name = asString(data.name);
  const embeds = parseEmbeds(data.embeds);
  const hasSubpage = Boolean(bodyHtml || embeds.length > 0);
  const externalMore = asString(data.more_url);
  const moreUrl = hasSubpage ? sitePath(`/experiments/${slug}/`) : resolveMaybeAsset(externalMore);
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
    nameHtml: nameHtml || name,
    pageTitle: asString(data.page_title) || name,
    pageTitleHtml: pageTitleHtml || nameHtml || asString(data.page_title) || name,
    contactName: asString(data.contact_name),
    contactEmail: asString(data.contact_email),
    sponsors: asSponsorVariant(data.sponsors, filePath),
    embeds,
    bodyHtml
  };
}

export const allExperiments: ExperimentItem[] = Object.entries(rawExperimentDocs)
  .map(([filePath, doc]) => experimentItemFromDoc(filePath, doc))
  .sort((a, b) => b.timestamp - a.timestamp);

export const experimentPages: ExperimentItem[] = allExperiments.filter((exp) => exp.hasSubpage);

export function getExperimentBySlug(slug: string): ExperimentItem | undefined {
  return experimentPages.find((exp) => exp.slug === slug);
}

export function workshopItemFromDoc(
  filePath: string,
  { data, bodyHtml, titleHtml, headingHtml, locationHtml, registrationNoteHtml }: CompiledMarkdownDocument
): WorkshopItem {
  const slug = slugFromPath(filePath);
  const { timestamp, formatted, iso, end } = formatEventWhen(data.date, data.end);
  const title = asString(data.title);
  const heading = asString(data.heading) || title;
  const days = parseWorkshopDays(data.days, filePath);
  const hasSubpage = Boolean(bodyHtml || days.length > 0);
  return {
    slug,
    title,
    titleHtml: titleHtml || title,
    heading,
    headingHtml: headingHtml || titleHtml || heading,
    hasSubpage,
    moreUrl: hasSubpage ? sitePath(`/workshops/${slug}/`) : '',
    date: iso,
    end,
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
    days,
    bodyHtml
  };
}

export const allWorkshops: WorkshopItem[] = Object.entries(rawWorkshopDocs)
  .map(([filePath, doc]) => workshopItemFromDoc(filePath, doc))
  .sort((a, b) => b.timestamp - a.timestamp);

export const workshopPages: WorkshopItem[] = allWorkshops.filter((workshop) => workshop.hasSubpage);

export function getWorkshopBySlug(slug: string): WorkshopItem | undefined {
  return workshopPages.find((w) => w.slug === slug);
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
