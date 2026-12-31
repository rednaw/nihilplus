import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { formatDate, SEMINAR_TIME_ZONE } from './dates.ts';
import {
  allExperiments,
  allNews,
  allPeople,
  allPublications,
  allSeminars,
  allWorkshops,
  compareNewestFirst,
  contactPage,
  experimentPages,
  experimentsPage,
  getExperimentBySlug,
  getSeminarBySlug,
  getWorkshopBySlug,
  homePage,
  latestNews,
  newsPage,
  peoplePage,
  publicationsByYear,
  publicationsPage,
  seminarPage,
  seminarPages,
  workshopPages,
  workshopsPage
} from './server/content.ts';
import { SITE_BASE } from './site-config.ts';

const staticRoot = resolve(import.meta.dirname, '../../static');

function assertLocalAssetExists(url: string, context: string) {
  if (!url.startsWith(`${SITE_BASE}/assets/`)) return;
  const rel = url.slice(SITE_BASE.length + 1);
  expect(
    existsSync(resolve(staticRoot, rel)),
    `Missing static asset "${rel}" referenced by ${context}`
  ).toBe(true);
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
    expect(Array.isArray(allExperiments)).toBe(true);
    expect(Array.isArray(allWorkshops)).toBe(true);
    expect(Array.isArray(allPublications)).toBe(true);
    expect(latestNews).toEqual(allNews.slice(0, 3));
    for (const collection of [allNews, allSeminars, allExperiments, allWorkshops]) {
      expect([...collection].sort(compareNewestFirst)).toEqual(collection);
    }
    expect(getSeminarBySlug('non-existent-slug')).toBeUndefined();
    expect(getExperimentBySlug('non-existent-slug')).toBeUndefined();
    expect(getWorkshopBySlug('non-existent-slug')).toBeUndefined();
    expect(contactPage.mailingList).not.toBeNull();
    expect(contactPage.mailingList?.subscribeHref).toMatch(/^mailto:/);
    expect(contactPage.mailingList?.unsubscribeHref).toMatch(/^mailto:/);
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

    for (const exp of allExperiments) {
      assertValidDate(exp.timestamp, `experiment "${exp.slug}" (${exp.date})`);
      if (exp.hasSubpage) {
        expect(exp.moreUrl).toBe(`${SITE_BASE}/experiments/${exp.slug}/`);
        expect(getExperimentBySlug(exp.slug)).toEqual(exp);
      } else {
        expect(exp.moreUrl).toBe('');
        expect(getExperimentBySlug(exp.slug)).toBeUndefined();
      }
    }
    expect(experimentPages).toEqual(allExperiments.filter((exp) => exp.hasSubpage));

    for (const w of allWorkshops) {
      assertValidDate(w.timestamp, `workshop "${w.slug}" (${w.date})`);
      if (w.end) {
        assertValidDate(formatDate(w.end, true, SEMINAR_TIME_ZONE).timestamp, `workshop "${w.slug}" end (${w.end})`);
      }
      expect(w.hasSubpage).toBe(Boolean(w.bodyHtml));
      if (w.hasSubpage) {
        expect(w.moreUrl).toBe(`${SITE_BASE}/workshops/${w.slug}/`);
        expect(getWorkshopBySlug(w.slug)).toEqual(w);
      } else {
        expect(w.moreUrl).toBe('');
        expect(getWorkshopBySlug(w.slug)).toBeUndefined();
      }
    }
    expect(workshopPages).toEqual(allWorkshops.filter((workshop) => workshop.hasSubpage));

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
    assertHtmlAssetsExist(homePage.bodyHtml, 'page "home"');
    assertHtmlAssetsExist(newsPage.bodyHtml, 'page "news"');
    assertHtmlAssetsExist(seminarPage.bodyHtml, 'page "seminar"');
    assertHtmlAssetsExist(peoplePage.bodyHtml, 'page "people"');
    assertHtmlAssetsExist(experimentsPage.bodyHtml, 'page "experiments"');
    assertHtmlAssetsExist(workshopsPage.bodyHtml, 'page "workshops"');
    assertHtmlAssetsExist(publicationsPage.bodyHtml, 'page "publications"');
    assertHtmlAssetsExist(contactPage.bodyHtml, 'page "contact"');
    assertImagesHaveAlt(homePage.bodyHtml, 'page "home"');
    assertImagesHaveAlt(newsPage.bodyHtml, 'page "news"');
    assertImagesHaveAlt(seminarPage.bodyHtml, 'page "seminar"');
    assertImagesHaveAlt(peoplePage.bodyHtml, 'page "people"');
    assertImagesHaveAlt(experimentsPage.bodyHtml, 'page "experiments"');
    assertImagesHaveAlt(workshopsPage.bodyHtml, 'page "workshops"');
    assertImagesHaveAlt(publicationsPage.bodyHtml, 'page "publications"');
    assertImagesHaveAlt(contactPage.bodyHtml, 'page "contact"');
    for (const colHtml of contactPage.columnsHtml) {
      assertHtmlAssetsExist(colHtml, 'page "contact" column');
      assertImagesHaveAlt(colHtml, 'page "contact" column');
    }
    for (const p of allPeople) {
      assertLocalAssetExists(p.img, `person "${p.fullName}"`);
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
    for (const e of allExperiments) {
      const ctx = `experiment "${e.name}"`;
      assertLocalAssetExists(e.slides, ctx);
      assertLocalAssetExists(e.paper, ctx);
      assertLocalAssetExists(e.directory, ctx);
      assertLocalAssetExists(e.moreUrl, ctx);
      assertHtmlAssetsExist(e.summaryHtml, ctx);
      assertHtmlAssetsExist(e.bodyHtml, ctx);
      assertImagesHaveAlt(e.summaryHtml, ctx);
      assertImagesHaveAlt(e.bodyHtml, ctx);
    }
    for (const w of allWorkshops) {
      const ctx = `workshop "${w.slug}"`;
      assertHtmlAssetsExist(w.locationHtml, ctx);
      assertHtmlAssetsExist(w.bodyHtml, ctx);
      assertImagesHaveAlt(w.locationHtml, ctx);
      assertImagesHaveAlt(w.bodyHtml, ctx);
    }
    for (const pub of allPublications) {
      const ctx = `publication "${pub.key}"`;
      assertLocalAssetExists(pub.urlPaper, ctx);
      assertLocalAssetExists(pub.urlLink, ctx);
      assertLocalAssetExists(pub.urlSlides, ctx);
    }
  });
});
