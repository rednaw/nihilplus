import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { formatDate, SEMINAR_TIME_ZONE } from './dates.ts';
import {
  allNews,
  allPeople,
  allPublications,
  allSeminars,
  allEvents,
  compareNewestFirst,
  contactPage,
  footerPage,
  getSeminarBySlug,
  getEventBySlug,
  homePage,
  latestNews,
  newsPage,
  peoplePage,
  publicationsByYear,
  publicationsPage,
  seminarPage,
  seminarPages,
  eventPages,
  eventsPage
} from './server/content.ts';
import { isConvertibleRaster, sourceRasterCandidates } from './published-images.ts';
import { SITE_BASE } from './site-config.ts';

const staticRoot = resolve(import.meta.dirname, '../../static');

function publishedAssetRel(url: string): string {
  const path = url.split(/[?#]/)[0] ?? url;
  return path.slice(SITE_BASE.length + 1);
}

function assertLocalAssetExists(url: string, context: string) {
  if (!url.startsWith(`${SITE_BASE}/assets/`)) return;
  const rel = publishedAssetRel(url);
  expect(
    isConvertibleRaster(rel),
    `${context} still publishes convertible raster "${rel}"`
  ).toBe(false);
  const found = sourceRasterCandidates(rel).some((candidate) =>
    existsSync(resolve(staticRoot, candidate))
  );
  expect(found, `Missing static asset "${rel}" referenced by ${context}`).toBe(true);
}

function assertHtmlAssetsExist(html: string, context: string) {
  for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    assertLocalAssetExists(m[1], context);
  }
}

function assertImagesHaveAlt(html: string, context: string) {
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    expect(/\balt\s*=/.test(m[0]), `Image missing alt in ${context}: ${m[0]}`).toBe(true);
  }
}

function assertValidDate(timestamp: number, context: string) {
  expect(timestamp, `${context} has invalid date`).toBeGreaterThan(0);
}

describe('live content checks', () => {
  it('loads collections without requiring them to be non-empty', () => {
    expect(Array.isArray(allNews)).toBe(true);
    expect(Array.isArray(allSeminars)).toBe(true);
    expect(Array.isArray(allPeople)).toBe(true);
    expect(Array.isArray(allEvents)).toBe(true);
    expect(Array.isArray(allPublications)).toBe(true);
    expect(latestNews).toEqual(allNews.slice(0, 3));
    for (const collection of [allNews, allSeminars, allEvents]) {
      expect([...collection].sort(compareNewestFirst)).toEqual(collection);
    }
    expect(getSeminarBySlug('non-existent-slug')).toBeUndefined();
    expect(getEventBySlug('non-existent-slug')).toBeUndefined();
    expect(seminarPage.mailingList).not.toBeNull();
    expect(seminarPage.mailingList?.subscribeHref).toMatch(/^mailto:/);
    expect(seminarPage.mailingList?.unsubscribeHref).toMatch(/^mailto:/);
    expect(footerPage.fundingHtml).toMatch(/European Research Council/);
    expect(footerPage.logos.length).toBeGreaterThan(0);
  });

  it('validates live dates', () => {
    for (const item of allNews) {
      assertValidDate(item.timestamp, `news "${item.slug}" (${item.date})`);
      if (item.end) {
        assertValidDate(formatDate(item.end).timestamp, `news "${item.slug}" end (${item.end})`);
      }
    }
    for (const item of allSeminars) {
      assertValidDate(item.timestamp, `seminar "${item.slug}" (${item.date})`);
      expect(item.locationHtml, `seminar "${item.slug}" location`).toBeTruthy();
      if (item.meetingUrl) {
        expect(item.meetingUrl, `seminar "${item.slug}" meeting link`).toMatch(/^https?:\/\//);
      }
      expect(item.locationHtml, `seminar "${item.slug}" location`).not.toMatch(/zoom\.us/i);
      expect(item.hasSubpage).toBe(Boolean(item.abstractHtml));
      if (item.hasSubpage) {
        expect(item.moreUrl).toBe(`${SITE_BASE}/seminars/${item.slug}/`);
        expect(getSeminarBySlug(item.slug)).toEqual(item);
      } else {
        expect(item.moreUrl).toBe('');
        expect(getSeminarBySlug(item.slug)).toBeUndefined();
      }
    }
    expect(seminarPages).toEqual(allSeminars.filter((seminar) => seminar.hasSubpage));

    for (const event of allEvents) {
      assertValidDate(event.timestamp, `event "${event.slug}" (${event.date})`);
      if (event.end) {
        assertValidDate(formatDate(event.end, true, SEMINAR_TIME_ZONE).timestamp, `event "${event.slug}" end (${event.end})`);
      }
      expect(event.hasSubpage).toBe(Boolean(event.bodyHtml));
      if (event.hasSubpage) {
        expect(event.moreUrl).toBe(`${SITE_BASE}/events/${event.slug}/`);
        expect(getEventBySlug(event.slug)).toEqual(event);
      } else {
        expect(event.moreUrl).toBe('');
        expect(getEventBySlug(event.slug)).toBeUndefined();
      }
    }
    expect(eventPages).toEqual(allEvents.filter((event) => event.hasSubpage));

    const keys = new Set<string>();
    for (const pub of allPublications) {
      expect(keys.has(pub.key), `Duplicate publication key "${pub.key}"`).toBe(false);
      keys.add(pub.key);
    }
    let totalGrouped = 0;
    for (let i = 0; i < publicationsByYear.length; i++) {
      const group = publicationsByYear[i];
      expect(group.entries.length).toBeGreaterThan(0);
      totalGrouped += group.entries.length;
      if (i > 0) {
        expect(publicationsByYear[i - 1].year ?? -1).toBeGreaterThan(group.year ?? -1);
      }
    }
    expect(totalGrouped).toBe(allPublications.length);
  });

  it('resolves every referenced local image, PDF, and slide in static/', () => {
    expect(homePage.descriptionHeading).toBeTruthy();
    expect(homePage.newsHeading).toBeTruthy();
    assertHtmlAssetsExist(homePage.bodyHtml, 'page "home"');
    assertHtmlAssetsExist(homePage.descriptionHeadingHtml, 'page "home" description heading');
    assertHtmlAssetsExist(homePage.newsHeadingHtml, 'page "home" news heading');
    assertHtmlAssetsExist(newsPage.bodyHtml, 'page "news"');
    assertHtmlAssetsExist(seminarPage.bodyHtml, 'page "seminar"');
    assertHtmlAssetsExist(peoplePage.bodyHtml, 'page "people"');
    assertHtmlAssetsExist(eventsPage.bodyHtml, 'page "events"');
    assertHtmlAssetsExist(publicationsPage.bodyHtml, 'page "publications"');
    assertHtmlAssetsExist(contactPage.bodyHtml, 'page "contact"');
    assertHtmlAssetsExist(footerPage.fundingHtml, 'page "footer"');
    for (const logo of footerPage.logos) {
      assertLocalAssetExists(logo.src, `footer logo "${logo.alt}"`);
    }
    assertImagesHaveAlt(homePage.bodyHtml, 'page "home"');
    assertImagesHaveAlt(newsPage.bodyHtml, 'page "news"');
    assertImagesHaveAlt(seminarPage.bodyHtml, 'page "seminar"');
    assertImagesHaveAlt(peoplePage.bodyHtml, 'page "people"');
    assertImagesHaveAlt(eventsPage.bodyHtml, 'page "events"');
    assertImagesHaveAlt(publicationsPage.bodyHtml, 'page "publications"');
    assertImagesHaveAlt(contactPage.bodyHtml, 'page "contact"');
    for (const colHtml of contactPage.columnsHtml) {
      assertHtmlAssetsExist(colHtml, 'page "contact" column');
      assertImagesHaveAlt(colHtml, 'page "contact" column');
    }
    for (const p of allPeople) {
      if (p.img) assertLocalAssetExists(p.img, `person "${p.fullName}"`);
    }
    for (const s of allSeminars) {
      const ctx = `seminar "${s.date} ${s.author}"`;
      assertLocalAssetExists(s.slidesUrl, ctx);
      if (s.meetingUrl) assertLocalAssetExists(s.meetingUrl, ctx);
      assertHtmlAssetsExist(s.titleHtml, ctx);
      assertHtmlAssetsExist(s.locationHtml, ctx);
      assertHtmlAssetsExist(s.abstractHtml, ctx);
      assertImagesHaveAlt(s.titleHtml, ctx);
      assertImagesHaveAlt(s.locationHtml, ctx);
      assertImagesHaveAlt(s.abstractHtml, ctx);
    }
    for (const n of allNews) {
      const ctx = `news "${n.date}"`;
      assertLocalAssetExists(n.url, ctx);
      assertHtmlAssetsExist(n.titleHtml, ctx);
      assertHtmlAssetsExist(n.bodyHtml, ctx);
      assertImagesHaveAlt(n.bodyHtml, ctx);
    }
    for (const event of allEvents) {
      const ctx = `event "${event.slug}"`;
      assertHtmlAssetsExist(event.locationHtml, ctx);
      assertHtmlAssetsExist(event.bodyHtml, ctx);
      assertImagesHaveAlt(event.locationHtml, ctx);
      assertImagesHaveAlt(event.bodyHtml, ctx);
    }
    for (const pub of allPublications) {
      const ctx = `publication "${pub.key}"`;
      assertLocalAssetExists(pub.urlPaper, ctx);
      assertLocalAssetExists(pub.urlLink, ctx);
      assertLocalAssetExists(pub.urlSlides, ctx);
    }
  });
});
