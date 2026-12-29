import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';
import {
  allExperiments,
  allNews,
  allPeople,
  allPublications,
  allSeminars,
  allWorkshops,
  asPersonRole,
  asRowKind,
  asSponsorVariant,
  contactPage,
  experimentPages,
  experimentsPage,
  getExperimentBySlug,
  getSeminarBySlug,
  getWorkshopBySlug,
  homePage,
  latestNews,
  peoplePage,
  publicationsByYear,
  publicationsPage,
  seminarPage,
  seminarPages,
  workshopIsPast,
  workshopPages,
  workshopsPage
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

function assertImagesHaveAlt(html: string, context: string) {
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    expect(/\balt\s*=/.test(m[0]), `Image missing alt in ${context}: ${m[0]}`).toBe(true);
  }
}

describe('content collections', () => {
  it('loads all collections and CMS page content as non-empty', () => {
    for (const [name, doc] of [
      ['home', homePage],
      ['seminar', seminarPage],
      ['people', peoplePage],
      ['experiments', experimentsPage],
      ['workshops', workshopsPage],
      ['publications', publicationsPage]
    ] as const) {
      expect(doc.heading.length, `page "${name}" missing heading`).toBeGreaterThan(0);
      expect(doc.bodyHtml.length, `page "${name}" missing body`).toBeGreaterThan(0);
    }
    expect(contactPage.heading.length).toBeGreaterThan(0);
    expect(contactPage.columnsHtml.length).toBeGreaterThan(0);
    expect(contactPage.mailingList?.subscribeHref).toContain('mailto:');
    expect(seminarPage.mailingList?.subscribeHref).toContain('mailto:');
    expect(decodeURIComponent(contactPage.mailingList?.unsubscribeHref ?? '')).toContain(
      'unsubscribe from the mailing list'
    );
    expect(decodeURIComponent(seminarPage.mailingList?.unsubscribeHref ?? '')).toContain(
      'unsubscribe from the mailing list'
    );
    expect(peoplePage.heading).toBe('NihilPlus People');
    expect(allNews.length).toBeGreaterThan(0);
    expect(latestNews).toEqual(allNews.slice(0, 3));
    expect(allSeminars.length).toBeGreaterThan(0);
    expect(allPeople.length).toBeGreaterThan(0);
    expect(allExperiments.length).toBeGreaterThan(0);
    expect(allWorkshops.length).toBeGreaterThan(0);
    expect(allPublications.length).toBeGreaterThan(0);
    expect(publicationsByYear.length).toBeGreaterThan(0);
  });

  it('validates news dates, required titles, and descending order', () => {
    for (let i = 0; i < allNews.length; i++) {
      const item = allNews[i];
      expect(item.timestamp, `news[${i}] (${item.date}) has invalid date`).toBeGreaterThan(0);
      expect(item.formattedDate.length, `news[${i}] missing formattedDate`).toBeGreaterThan(0);
      expect(item.title.length, `news[${i}] (${item.date}) missing title`).toBeGreaterThan(0);
      expect(item.titleHtml.length, `news[${i}] (${item.date}) missing titleHtml`).toBeGreaterThan(0);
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
      expect(item.hasSubpage).toBe(Boolean(item.abstractHtml || item.days.length > 0));
      if (item.hasSubpage) {
        expect(item.moreUrl).toBe(`${SITE_BASE}/seminars/${item.slug}/`);
        expect(getSeminarBySlug(item.slug)).toEqual(item);
      } else {
        expect(item.moreUrl).toBe('');
        expect(getSeminarBySlug(item.slug)).toBeUndefined();
      }
      if (i > 0) {
        expect(allSeminars[i - 1].timestamp).toBeLessThanOrEqual(item.timestamp);
      }
    }

    expect(seminarPages.length).toBeGreaterThan(0);
    expect(getSeminarBySlug('non-existent-slug')).toBeUndefined();
  });

  it('treats seminar clock times as Europe/Amsterdam', () => {
    const winter = allSeminars.find((s) => s.date === '2026-11-13 16:00');
    const summer = allSeminars.find((s) => s.date === '2026-06-22 16:00');
    expect(winter?.formattedDate).toBe('13 November 2026 16:00');
    expect(summer?.formattedDate).toBe('22 June 2026 16:00');
    expect(winter?.timestamp).toBe(Date.UTC(2026, 10, 13, 15, 0));
    expect(summer?.timestamp).toBe(Date.UTC(2026, 5, 22, 14, 0));
  });

  it('validates people fields and orders main -> collaborator -> alumni, sorted by lastname', () => {
    const roleOrder = { main: 0, collaborator: 1, alumni: 2 };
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
        person.role in roleOrder,
        `person "${person.fullName}" has invalid role "${person.role}"`
      ).toBe(true);
    }

    for (let i = 1; i < allPeople.length; i++) {
      const prev = allPeople[i - 1];
      const curr = allPeople[i];
      expect(roleOrder[prev.role]).toBeLessThanOrEqual(roleOrder[curr.role]);
      if (prev.role === curr.role) {
        expect(
          prev.lastname.localeCompare(curr.lastname, 'en', { sensitivity: 'base' })
        ).toBeLessThanOrEqual(0);
      }
    }
  });

  it('validates experiments, sub-pages, nav links, and descending order', () => {
    for (let i = 0; i < allExperiments.length; i++) {
      const exp = allExperiments[i];
      expect(exp.slug.length, `experiment[${i}] missing slug`).toBeGreaterThan(0);
      expect(exp.name.length, `experiment[${i}] missing name`).toBeGreaterThan(0);
      expect(exp.authors.length, `experiment "${exp.name}" missing authors`).toBeGreaterThan(0);
      expect(exp.timestamp, `experiment "${exp.name}" (${exp.date}) has invalid date`).toBeGreaterThan(
        0
      );
      if (exp.hasSubpage) {
        expect(exp.moreUrl).toBe(`${SITE_BASE}/experiments/${exp.slug}/`);
        expect(getExperimentBySlug(exp.slug)).toEqual(exp);
      }
      if (i > 0) {
        expect(allExperiments[i - 1].timestamp).toBeGreaterThanOrEqual(exp.timestamp);
      }
    }

    expect(experimentPages.length).toBeGreaterThan(0);
    expect(getExperimentBySlug('non-existent-slug')).toBeUndefined();
  });

  it('validates workshops, schedules, slug lookups, and descending order', () => {
    for (let i = 0; i < allWorkshops.length; i++) {
      const w = allWorkshops[i];
      expect(w.slug.length, `workshop[${i}] missing slug`).toBeGreaterThan(0);
      expect(w.title.length, `workshop "${w.slug}" missing title`).toBeGreaterThan(0);
      expect(w.heading.length, `workshop "${w.slug}" missing heading`).toBeGreaterThan(0);
      expect(w.dateLabel.length, `workshop "${w.slug}" missing dateLabel`).toBeGreaterThan(0);
      expect(w.timestamp, `workshop "${w.slug}" (${w.date}) has invalid date`).toBeGreaterThan(0);
      expect(w.hasSubpage).toBe(Boolean(w.bodyHtml || w.days.length > 0));
      if (w.hasSubpage) {
        expect(w.moreUrl).toBe(`${SITE_BASE}/workshops/${w.slug}/`);
        expect(getWorkshopBySlug(w.slug)).toEqual(w);
      } else {
        expect(w.moreUrl).toBe('');
        expect(getWorkshopBySlug(w.slug)).toBeUndefined();
      }
      for (const day of w.days) {
        expect(day.rows.length, `workshop "${w.slug}" day "${day.label}" has no rows`).toBeGreaterThan(
          0
        );
      }
      if (i > 0) {
        expect(allWorkshops[i - 1].timestamp).toBeGreaterThanOrEqual(w.timestamp);
      }
    }

    expect(workshopPages.length).toBeGreaterThan(0);
    expect(getWorkshopBySlug('non-existent-slug')).toBeUndefined();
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
    assertHtmlAssetsExist(homePage.bodyHtml, 'page "home"');
    assertHtmlAssetsExist(seminarPage.bodyHtml, 'page "seminar"');
    assertHtmlAssetsExist(peoplePage.bodyHtml, 'page "people"');
    assertHtmlAssetsExist(experimentsPage.bodyHtml, 'page "experiments"');
    assertHtmlAssetsExist(workshopsPage.bodyHtml, 'page "workshops"');
    assertHtmlAssetsExist(publicationsPage.bodyHtml, 'page "publications"');
    assertHtmlAssetsExist(contactPage.bodyHtml, 'page "contact"');
    assertImagesHaveAlt(homePage.bodyHtml, 'page "home"');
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
      assertLocalAssetExists(w.posterUrl, ctx);
      assertHtmlAssetsExist(w.locationHtml, ctx);
      assertHtmlAssetsExist(w.registrationNoteHtml, ctx);
      assertHtmlAssetsExist(w.bodyHtml, ctx);
      assertImagesHaveAlt(w.locationHtml, ctx);
      assertImagesHaveAlt(w.registrationNoteHtml, ctx);
      assertImagesHaveAlt(w.bodyHtml, ctx);
      for (const day of w.days) {
        for (const row of day.rows) {
          assertLocalAssetExists(row.linkUrl, `${ctx} row "${row.time}"`);
        }
      }
    }
    for (const pub of allPublications) {
      const ctx = `publication "${pub.key}"`;
      assertLocalAssetExists(pub.urlPaper, ctx);
      assertLocalAssetExists(pub.urlLink, ctx);
      assertLocalAssetExists(pub.urlSlides, ctx);
    }
  });

  it('treats a workshop as past only after its start date', () => {
    expect(workshopIsPast('2024-01-31', '2026-12-28')).toBe(true);
    expect(workshopIsPast('2026-12-28', '2026-12-28')).toBe(false);
    expect(workshopIsPast('2027-01-15', '2026-12-28')).toBe(false);
    expect(workshopIsPast('', '2026-12-28')).toBe(false);
  });

  it('rejects unknown role, sponsor, and schedule-row values with the file name', () => {
    expect(asPersonRole('main', 'people/a.md')).toBe('main');
    expect(asSponsorVariant('', 'exps/a.md')).toBe('none');
    expect(asSponsorVariant('none', 'exps/a.md')).toBe('none');
    expect(asRowKind('other', 'workshops/a.md')).toBe('other');

    expect(() => asPersonRole('core', 'people/a.md')).toThrow(
      'people/a.md: unknown role "core". Expected main, collaborator, or alumni.'
    );
    expect(() => asPersonRole('', 'people/a.md')).toThrow(
      'people/a.md: unknown role "(missing)". Expected main, collaborator, or alumni.'
    );
    expect(() => asSponsorVariant('nwo', 'workshops/a.md')).toThrow(
      'workshops/a.md: unknown sponsors "nwo". Expected none, research, or workshop.'
    );
    expect(() => asRowKind('coffee', 'workshops/a.md')).toThrow(
      'workshops/a.md: unknown schedule row kind "coffee". Expected talk, break, session, or other.'
    );
    expect(() => asRowKind('', 'workshops/a.md')).toThrow(
      'workshops/a.md: unknown schedule row kind "(missing)". Expected talk, break, session, or other.'
    );
  });

  it('validates static/admin/config.yml syntax, collections, and media folders', () => {
    const repoRoot = resolve(import.meta.dirname, '../..');
    const configPath = resolve(repoRoot, 'static/admin/config.yml');
    expect(existsSync(configPath)).toBe(true);
    const adminHtml = readFileSync(resolve(repoRoot, 'static/admin/index.html'), 'utf8');
    expect(adminHtml).toContain('src="./cms.js"');
    const appHtml = readFileSync(resolve(repoRoot, 'src/app.html'), 'utf8');
    expect(appHtml).not.toContain('computer-modern-web-font');
    expect(appHtml).not.toContain('cdn.jsdelivr.net/gh/');
    const layout = readFileSync(resolve(repoRoot, 'src/routes/+layout.svelte'), 'utf8');
    expect(layout).toContain("import 'computer-modern/cmu-serif.css'");
    const globalCss = readFileSync(resolve(repoRoot, 'src/lib/styles/global.css'), 'utf8');
    expect(globalCss).toContain("'CMU Serif'");
    expect(globalCss).not.toContain("'Computer Modern Serif'");
    const pkg = JSON.parse(readFileSync(resolve(repoRoot, 'package.json'), 'utf8')) as {
      devDependencies?: Record<string, string>;
    };
    expect(pkg.devDependencies?.['computer-modern']).toMatch(/^\^?\d+\.\d+\.\d+$/);
    expect(pkg.devDependencies?.['@sveltia/cms']).toMatch(/^\^?\d+\.\d+\.\d+$/);
    const renovate = JSON.parse(readFileSync(resolve(repoRoot, 'renovate.json'), 'utf8')) as {
      customManagers?: Array<{ matchStrings?: string[] }>;
    };
    const renovatePatterns = (renovate.customManagers ?? []).flatMap((m) => m.matchStrings ?? []);
    expect(renovatePatterns.some((p) => p.includes('@sveltia/cms'))).toBe(false);
    expect(renovatePatterns.some((p) => p.includes('computer-modern-web-font'))).toBe(false);

    const cfg = parseYaml(readFileSync(configPath, 'utf8')) as {
      backend: { name: string; repo: string; branch: string; base_url: string };
      media_folder: string;
      collections: Array<{
        name: string;
        folder?: string;
        files?: Array<{ name?: string; file: string; format?: string }>;
        fields?: unknown[];
      }>;
    };

    expect(cfg.backend.name).toBe('github');
    expect(cfg.backend.repo).toBe('rednaw/nihilplus');
    expect(cfg.backend.base_url).toBe('https://auth.rednaw.nl');
    expect(existsSync(resolve(repoRoot, cfg.media_folder))).toBe(true);

    const collectionNames = cfg.collections.map((c) => c.name);
    expect(collectionNames).toEqual(
      expect.arrayContaining([
        'news',
        'seminars',
        'experiments',
        'workshops',
        'people',
        'publications',
        'pages'
      ])
    );
    const pubCol = cfg.collections.find((c) => c.name === 'publications');
    expect(pubCol?.files).toContainEqual(
      expect.objectContaining({
        name: 'papers',
        file: 'src/content/papers.bib',
        format: 'raw'
      })
    );

    function checkMediaFolders(fields: unknown[] | undefined) {
      if (!Array.isArray(fields)) return;
      for (const f of fields) {
        if (!f || typeof f !== 'object') continue;
        const field = f as { media_folder?: string; fields?: unknown[] };
        if (field.media_folder) {
          const rel = field.media_folder.replace(/^\/+/, '');
          expect(existsSync(resolve(repoRoot, rel)), `Missing media_folder "${rel}"`).toBe(true);
        }
        checkMediaFolders(field.fields);
      }
    }

    for (const col of cfg.collections) {
      if (col.folder) {
        expect(existsSync(resolve(repoRoot, col.folder)), `Missing folder "${col.folder}"`).toBe(
          true
        );
      }
      if (col.files) {
        for (const fileEntry of col.files) {
          expect(
            existsSync(resolve(repoRoot, fileEntry.file)),
            `Missing file "${fileEntry.file}"`
          ).toBe(true);
        }
      }
      checkMediaFolders(col.fields);
    }
  });
});
