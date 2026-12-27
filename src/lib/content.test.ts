import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  allExperiments,
  allNews,
  allPeople,
  allPublications,
  allSeminars,
  latestNews,
  publicationsByYear
} from './content.ts';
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

describe('content collections', () => {
  it('loads all collections as non-empty lists', () => {
    expect(allNews.length).toBeGreaterThan(0);
    expect(latestNews).toEqual(allNews.slice(0, 3));
    expect(allSeminars.length).toBeGreaterThan(0);
    expect(allPeople.length).toBeGreaterThan(0);
    expect(allExperiments.length).toBeGreaterThan(0);
    expect(allPublications.length).toBeGreaterThan(0);
    expect(publicationsByYear.length).toBeGreaterThan(0);
  });

  it('validates news dates, required fields, and descending order', () => {
    for (let i = 0; i < allNews.length; i++) {
      const item = allNews[i];
      expect(item.timestamp, `news[${i}] (${item.date}) has invalid date`).toBeGreaterThan(0);
      expect(item.formattedDate.length, `news[${i}] missing formattedDate`).toBeGreaterThan(0);
      expect(item.html.length, `news[${i}] (${item.date}) has empty body`).toBeGreaterThan(0);
      if (i > 0) {
        expect(allNews[i - 1].timestamp).toBeGreaterThanOrEqual(item.timestamp);
      }
    }
  });

  it('validates seminar dates, required fields, and ascending order', () => {
    for (let i = 0; i < allSeminars.length; i++) {
      const item = allSeminars[i];
      expect(item.timestamp, `seminar[${i}] (${item.date}) has invalid date`).toBeGreaterThan(0);
      expect(item.author.length, `seminar[${i}] (${item.date}) missing author`).toBeGreaterThan(0);
      expect(item.titleHtml.length, `seminar[${i}] (${item.date}) missing title`).toBeGreaterThan(
        0
      );
      if (i > 0) {
        expect(allSeminars[i - 1].timestamp).toBeLessThanOrEqual(item.timestamp);
      }
    }
  });

  it('validates people fields and places main before role=none, sorted by lastname', () => {
    const allowedRoles = new Set(['main', 'none']);
    for (const person of allPeople) {
      expect(person.name.length, `person "${person.fullName}" missing name`).toBeGreaterThan(0);
      expect(person.lastname.length, `person "${person.fullName}" missing lastname`).toBeGreaterThan(
        0
      );
      expect(
        person.affiliation.length,
        `person "${person.fullName}" missing affiliation`
      ).toBeGreaterThan(0);
      expect(
        allowedRoles.has(person.role),
        `person "${person.fullName}" has invalid role "${person.role}"`
      ).toBe(true);
    }

    const firstNoneIdx = allPeople.findIndex((p) => p.role === 'none');
    expect(firstNoneIdx).toBeGreaterThan(0);
    const mainGroup = allPeople.slice(0, firstNoneIdx);
    const otherGroup = allPeople.slice(firstNoneIdx);

    expect(mainGroup.every((p) => p.role === 'main')).toBe(true);
    expect(otherGroup.every((p) => p.role === 'none')).toBe(true);

    for (const group of [mainGroup, otherGroup]) {
      for (let i = 1; i < group.length; i++) {
        expect(
          group[i - 1].lastname.localeCompare(group[i].lastname, 'en', { sensitivity: 'base' })
        ).toBeLessThanOrEqual(0);
      }
    }
  });

  it('validates experiment dates, required fields, and descending order', () => {
    for (let i = 0; i < allExperiments.length; i++) {
      const exp = allExperiments[i];
      expect(exp.name.length, `experiment[${i}] missing name`).toBeGreaterThan(0);
      expect(exp.authors.length, `experiment "${exp.name}" missing authors`).toBeGreaterThan(0);
      expect(exp.timestamp, `experiment "${exp.name}" (${exp.date}) has invalid date`).toBeGreaterThan(
        0
      );
      if (i > 0) {
        expect(allExperiments[i - 1].timestamp).toBeGreaterThanOrEqual(exp.timestamp);
      }
    }
  });

  it('groups publications by descending year with unique keys', () => {
    const keys = new Set<string>();
    for (const pub of allPublications) {
      expect(keys.has(pub.key), `Duplicate publication key "${pub.key}"`).toBe(false);
      expect(pub.titleHtml.length, `Publication "${pub.key}" missing titleHtml`).toBeGreaterThan(0);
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
    for (const p of allPeople) {
      assertLocalAssetExists(p.img, `person "${p.fullName}"`);
    }
    for (const s of allSeminars) {
      const ctx = `seminar "${s.date} ${s.author}"`;
      assertLocalAssetExists(s.slidesUrl, ctx);
      assertHtmlAssetsExist(s.titleHtml, ctx);
      assertHtmlAssetsExist(s.locationHtml, ctx);
      assertHtmlAssetsExist(s.abstractHtml, ctx);
    }
    for (const n of allNews) {
      const ctx = `news "${n.date}"`;
      assertLocalAssetExists(n.url, ctx);
      assertHtmlAssetsExist(n.html, ctx);
    }
    for (const e of allExperiments) {
      const ctx = `experiment "${e.name}"`;
      assertLocalAssetExists(e.slides, ctx);
      assertLocalAssetExists(e.paper, ctx);
      assertLocalAssetExists(e.directory, ctx);
      assertLocalAssetExists(e.moreUrl, ctx);
      assertHtmlAssetsExist(e.descriptionHtml, ctx);
    }
    for (const pub of allPublications) {
      const ctx = `publication "${pub.key}"`;
      assertLocalAssetExists(pub.urlPaper, ctx);
      assertLocalAssetExists(pub.urlLink, ctx);
      assertLocalAssetExists(pub.urlSlides, ctx);
    }
  });
});
