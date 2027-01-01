import rawContactDoc from '#content/pages/contact.md';
import rawExperimentsDoc from '#content/pages/experiments.md';
import rawWorkshopsDoc from '#content/pages/workshops.md';
import rawHomeDoc from '#content/pages/home.md';
import rawNewsPageDoc from '#content/pages/news.md';
import rawPeopleDoc from '#content/pages/people.md';
import rawPublicationsDoc from '#content/pages/publications.md';
import rawSeminarDoc from '#content/pages/seminar.md';
import rawPapers from '#content/papers.bib';
import { eventIsPast, formatDate, formatEventWhen, SEMINAR_TIME_ZONE } from '../dates.ts';
import type { CompiledMarkdownDocument } from '../frontmatter.ts';
import type { PersonRole } from '../person.ts';
import type { PublicationEntry } from '../publications.ts';
import { SITE_BASE, assetPath, sitePath } from '../site-config.ts';
import { asString } from '../strings.ts';

const rawNewsDocs = import.meta.glob<CompiledMarkdownDocument>('../../content/news/*.md', {
  eager: true,
  import: 'default'
});
const rawSeminarDocs = import.meta.glob<CompiledMarkdownDocument>('../../content/seminars/*.md', {
  eager: true,
  import: 'default'
});
const rawPeopleDocs = import.meta.glob<CompiledMarkdownDocument>('../../content/people/*.md', {
  eager: true,
  import: 'default'
});
const rawExperimentDocs = import.meta.glob<CompiledMarkdownDocument>(
  '../../content/experiments/*.md',
  {
    eager: true,
    import: 'default'
  }
);
const rawWorkshopDocs = import.meta.glob<CompiledMarkdownDocument>('../../content/workshops/*.md', {
  eager: true,
  import: 'default'
});

export type { PersonRole };

export interface PageIntroContent {
  heading: string;
  headingHtml: string;
  subtitle: string;
  subtitleHtml: string;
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
  end: string;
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
  title: string;
  titleHtml: string;
  locationHtml: string;
  meetingUrl: string;
  slidesUrl: string;
  abstractHtml: string;
  hasSubpage: boolean;
  moreUrl: string;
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

export interface ExperimentItem {
  slug: string;
  name: string;
  date: string;
  formattedDate: string;
  timestamp: number;
  authors: string;
  slides: string;
  paper: string;
  directory: string;
  summaryHtml: string;
  moreUrl: string;
  hasSubpage: boolean;
  nameHtml: string;
  bodyHtml: string;
}

export interface WorkshopItem {
  slug: string;
  title: string;
  titleHtml: string;
  hasSubpage: boolean;
  moreUrl: string;
  date: string;
  end: string;
  timestamp: number;
  dateLabel: string;
  locationHtml: string;
  bodyHtml: string;
}

export interface PublicationGroup {
  year: number | null;
  label: string;
  entries: PublicationEntry[];
}

const ROLE_ORDER: Record<PersonRole, number> = {
  pi: 0,
  phd: 1,
  postdoc: 2,
  'project-assistant': 3,
  collaborator: 4
};

function slugFromPath(filePath: string): string {
  const base = filePath.split(/[/\\]/).pop() ?? filePath;
  return base.replace(/\.md$/i, '');
}

function unknownValue(filePath: string, field: string, value: string, allowed: string): never {
  throw new Error(`${filePath}: unknown ${field} "${value}". Expected ${allowed}.`);
}

export function asPersonRole(value: unknown, filePath: string): PersonRole {
  const v = asString(value).toLowerCase();
  if (v === 'pi' || v === 'phd' || v === 'postdoc' || v === 'project-assistant' || v === 'collaborator') {
    return v;
  }
  unknownValue(
    filePath,
    'role',
    asString(value) || '(missing)',
    'pi, phd, postdoc, project-assistant, or collaborator'
  );
}

function splitPathSuffix(value: string): { path: string; suffix: string } {
  const index = value.search(/[?#]/);
  if (index === -1) return { path: value, suffix: '' };
  return { path: value.slice(0, index), suffix: value.slice(index) };
}

function alreadyPrefixed(path: string, base = SITE_BASE): boolean {
  return Boolean(base) && (path === base || path.startsWith(`${base}/`));
}

export function resolveMaybeAsset(raw: string | null | undefined): string {
  const v = (raw ?? '').trim();
  if (!v) return '';
  if (/^(https?:\/\/|mailto:)/i.test(v)) return v;
  const { path, suffix } = splitPathSuffix(v);
  if (/^(?:\.?\/)?assets[/\\]/i.test(path)) {
    return assetPath(path) + suffix;
  }
  const rooted = path.startsWith('/') ? path : `/${path.replace(/^\/+/, '')}`;
  const normalized = suffix || rooted.endsWith('/') ? rooted : `${rooted}/`;
  if (alreadyPrefixed(normalized)) return `${normalized}${suffix}`;
  return `${sitePath(normalized)}${suffix}`;
}

export function compareNewestFirst<T extends { timestamp: number; slug: string }>(a: T, b: T): number {
  return b.timestamp - a.timestamp || a.slug.localeCompare(b.slug);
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

function pageIntro(doc: CompiledMarkdownDocument): PageIntroContent {
  const heading = asString(doc.data.heading);
  const subtitle = asString(doc.data.subtitle);
  return {
    heading,
    headingHtml: doc.headingHtml || heading,
    subtitle,
    subtitleHtml: doc.subtitleHtml || subtitle,
    bodyHtml: doc.bodyHtml
  };
}

export const homePage: PageIntroContent = pageIntro(rawHomeDoc);
export const newsPage: PageIntroContent = pageIntro(rawNewsPageDoc);
export const seminarPage: PageIntroContent = pageIntro(rawSeminarDoc);
export const peoplePage: PageIntroContent = pageIntro(rawPeopleDoc);
export const experimentsPage: PageIntroContent = pageIntro(rawExperimentsDoc);
export const workshopsPage: PageIntroContent = pageIntro(rawWorkshopsDoc);
export const publicationsPage: PageIntroContent = pageIntro(rawPublicationsDoc);

export const contactPage: ContactPageContent = {
  ...pageIntro(rawContactDoc),
  columnsHtml: rawContactDoc.columnsHtml ?? [],
  mailingList: parseMailingList(rawContactDoc.data)
};

export function newsItemFromDoc(
  filePath: string,
  { data, titleHtml, bodyHtml }: CompiledMarkdownDocument
): NewsItem {
  const { timestamp, formatted, iso, end } = formatEventWhen(data.date, data.end);
  const rawUrl = asString(data.url);
  const isExternal = /^https?:\/\//i.test(rawUrl);
  return {
    slug: slugFromPath(filePath),
    date: iso,
    end,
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
  .sort(compareNewestFirst);

export const latestNews: NewsItem[] = allNews.slice(0, 3);

export function seminarItemFromDoc(
  filePath: string,
  { data, bodyHtml, titleHtml, locationHtml }: CompiledMarkdownDocument
): SeminarItem {
  const slug = slugFromPath(filePath);
  const { timestamp, formatted, iso } = formatDate(data.date, true, SEMINAR_TIME_ZONE);
  const hasSubpage = Boolean(bodyHtml);
  return {
    slug,
    date: iso,
    timestamp,
    formattedDate: formatted,
    author: asString(data.author),
    title: asString(data.title),
    titleHtml,
    locationHtml,
    meetingUrl: resolveMaybeAsset(asString(data.meeting_link)),
    slidesUrl: resolveMaybeAsset(asString(data.slides)),
    abstractHtml: bodyHtml,
    hasSubpage,
    moreUrl: hasSubpage ? sitePath(`/seminars/${slug}/`) : ''
  };
}

export const allSeminars: SeminarItem[] = Object.entries(rawSeminarDocs)
  .map(([filePath, doc]) => seminarItemFromDoc(filePath, doc))
  .sort(compareNewestFirst);

export const seminarPages: SeminarItem[] = allSeminars.filter((seminar) => seminar.hasSubpage);

export function getSeminarBySlug(slug: string): SeminarItem | undefined {
  return seminarPages.find((seminar) => seminar.slug === slug);
}

export function trimPastSeminarForList(seminar: SeminarItem, now: number): SeminarItem {
  return eventIsPast(seminar.date, '', now)
    ? { ...seminar, meetingUrl: '', abstractHtml: '' }
    : seminar;
}

export function trimPastSeminarForDetail(seminar: SeminarItem, now: number): SeminarItem {
  return eventIsPast(seminar.date, '', now) ? { ...seminar, meetingUrl: '' } : seminar;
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
  { data, bodyHtml, summaryHtml, nameHtml }: CompiledMarkdownDocument
): ExperimentItem {
  const slug = slugFromPath(filePath);
  const { timestamp, formatted, iso } = formatDate(data.date, false);
  const name = asString(data.name);
  const hasSubpage = Boolean(bodyHtml);
  return {
    slug,
    name,
    date: iso,
    formattedDate: formatted,
    timestamp,
    authors: asString(data.authors),
    slides: resolveMaybeAsset(asString(data.slides)),
    paper: resolveMaybeAsset(asString(data.paper)),
    directory: resolveMaybeAsset(asString(data.directory)),
    summaryHtml,
    moreUrl: hasSubpage ? sitePath(`/experiments/${slug}/`) : '',
    hasSubpage,
    nameHtml: nameHtml || name,
    bodyHtml
  };
}

export const allExperiments: ExperimentItem[] = Object.entries(rawExperimentDocs)
  .map(([filePath, doc]) => experimentItemFromDoc(filePath, doc))
  .sort(compareNewestFirst);

export const experimentPages: ExperimentItem[] = allExperiments.filter((exp) => exp.hasSubpage);

export function getExperimentBySlug(slug: string): ExperimentItem | undefined {
  return experimentPages.find((exp) => exp.slug === slug);
}

export function workshopItemFromDoc(
  filePath: string,
  { data, bodyHtml, titleHtml, locationHtml }: CompiledMarkdownDocument
): WorkshopItem {
  const slug = slugFromPath(filePath);
  const { timestamp, formatted, iso, end } = formatEventWhen(data.date, data.end);
  const title = asString(data.title);
  const hasSubpage = Boolean(bodyHtml);
  return {
    slug,
    title,
    titleHtml: titleHtml || title,
    hasSubpage,
    moreUrl: hasSubpage ? sitePath(`/workshops/${slug}/`) : '',
    date: iso,
    end,
    timestamp,
    dateLabel: formatted,
    locationHtml,
    bodyHtml
  };
}

export const allWorkshops: WorkshopItem[] = Object.entries(rawWorkshopDocs)
  .map(([filePath, doc]) => workshopItemFromDoc(filePath, doc))
  .sort(compareNewestFirst);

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
