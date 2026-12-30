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
  experimentItemFromDoc,
  eventIsPast,
  experimentPages,
  experimentsPage,
  formatDate,
  getExperimentBySlug,
  getSeminarBySlug,
  getWorkshopBySlug,
  homePage,
  latestNews,
  newsItemFromDoc,
  newsPage,
  parseEmbeds,
  parseMailingList,
  parseWorkshopDays,
  peoplePage,
  publicationsByYear,
  publicationsPage,
  SEMINAR_TIME_ZONE,
  seminarItemFromDoc,
  seminarPage,
  seminarPages,
  workshopItemFromDoc,
  workshopPages,
  workshopsPage
} from './content.ts';
import type { CompiledMarkdownDocument } from './frontmatter.ts';
import { SITE_BASE } from './site-config.ts';

const staticRoot = resolve(import.meta.dirname, '../../static');

function doc(partial: Partial<CompiledMarkdownDocument> & { data?: Record<string, unknown> } = {}): CompiledMarkdownDocument {
  return {
    data: partial.data ?? {},
    bodyHtml: partial.bodyHtml ?? '',
    titleHtml: partial.titleHtml ?? '',
    headingHtml: partial.headingHtml ?? '',
    nameHtml: partial.nameHtml ?? '',
    pageTitleHtml: partial.pageTitleHtml ?? '',
    subtitleHtml: partial.subtitleHtml ?? '',
    locationHtml: partial.locationHtml ?? '',
    summaryHtml: partial.summaryHtml ?? '',
    registrationNoteHtml: partial.registrationNoteHtml ?? '',
    columnsHtml: partial.columnsHtml ?? []
  };
}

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

describe('sample content behaviour', () => {
  it('treats seminar clock times as Europe/Amsterdam', () => {
    const winter = seminarItemFromDoc(
      'seminars/sample-winter.md',
      doc({ data: { date: '2026-11-13 16:00', author: 'Ada', title: 'Winter talk' }, titleHtml: 'Winter talk' })
    );
    const summer = seminarItemFromDoc(
      'seminars/sample-summer.md',
      doc({ data: { date: '2026-06-22 16:00', author: 'Ada', title: 'Summer talk' }, titleHtml: 'Summer talk' })
    );
    expect(SEMINAR_TIME_ZONE).toBe('Europe/Amsterdam');
    expect(winter.formattedDate).toBe('13 November 2026 16:00');
    expect(summer.formattedDate).toBe('22 June 2026 16:00');
    expect(winter.timestamp).toBe(Date.UTC(2026, 10, 13, 15, 0));
    expect(summer.timestamp).toBe(Date.UTC(2026, 5, 22, 14, 0));
    expect(formatDate('2026-11-13 16:00', true, SEMINAR_TIME_ZONE).timestamp).toBe(winter.timestamp);
  });

  it('formats an optional seminar end and keeps workshop clock times in Europe/Amsterdam', () => {
    const seminar = seminarItemFromDoc(
      'seminars/sample-range.md',
      doc({
        data: {
          date: '2026-11-13 16:00',
          end: '2026-11-13 18:00',
          author: 'Ada',
          title: 'Range talk'
        },
        titleHtml: 'Range talk'
      })
    );
    expect(seminar.formattedDate).toBe('13 November 2026 16:00 – 13 November 2026 18:00');
    expect(seminar.end).toBe('2026-11-13 18:00');

    const workshop = workshopItemFromDoc(
      'workshops/sample-time.md',
      doc({
        data: {
          date: '2026-11-13 10:00',
          end: '2026-11-15 17:00',
          title: 'Timed workshop'
        }
      })
    );
    expect(workshop.timestamp).toBe(Date.UTC(2026, 10, 13, 9, 0));
    expect(workshop.dateLabel).toBe('13 November 2026 10:00 – 15 November 2026 17:00');
    expect(workshop.end).toBe('2026-11-15 17:00');
  });

  it('gives a seminar its own page only when it has a schedule or a body', () => {
    const listed = seminarItemFromDoc(
      'seminars/listed.md',
      doc({ data: { date: '2026-01-16 16:00', author: 'Ada', title: 'Listed' }, titleHtml: 'Listed' })
    );
    const withBody = seminarItemFromDoc(
      'seminars/with-body.md',
      doc({
        data: { date: '2026-01-16 16:00', author: 'Ada', title: 'Body' },
        titleHtml: 'Body',
        bodyHtml: '<p>Abstract.</p>'
      })
    );
    const withDays = seminarItemFromDoc(
      'seminars/with-days.md',
      doc({
        data: {
          date: '2026-01-16 16:00',
          author: 'Ada',
          title: 'Days',
          days: [{ label: 'Friday', rows: [{ kind: 'talk', time: '16:00' }] }]
        },
        titleHtml: 'Days'
      })
    );

    expect(listed.hasSubpage).toBe(false);
    expect(listed.moreUrl).toBe('');
    expect(withBody.hasSubpage).toBe(true);
    expect(withBody.moreUrl).toBe(`${SITE_BASE}/seminars/with-body/`);
    expect(withDays.hasSubpage).toBe(true);
    expect(withDays.moreUrl).toBe(`${SITE_BASE}/seminars/with-days/`);
    expect(withDays.days).toHaveLength(1);
  });

  it('gives a workshop its own page only when it has a schedule or a body', () => {
    const listed = workshopItemFromDoc(
      'workshops/listed.md',
      doc({ data: { date: '2026-03-01', title: 'Listed workshop' } })
    );
    const withBody = workshopItemFromDoc(
      'workshops/with-body.md',
      doc({ data: { date: '2026-03-01', title: 'Body workshop' }, bodyHtml: '<p>Programme.</p>' })
    );
    const withDays = workshopItemFromDoc(
      'workshops/with-days.md',
      doc({
        data: {
          date: '2026-03-01',
          title: 'Days workshop',
          days: [{ label: 'Day 1', rows: [{ kind: 'talk', time: '10:00' }] }]
        }
      })
    );

    expect(listed.hasSubpage).toBe(false);
    expect(listed.moreUrl).toBe('');
    expect(withBody.hasSubpage).toBe(true);
    expect(withBody.moreUrl).toBe(`${SITE_BASE}/workshops/with-body/`);
    expect(withDays.hasSubpage).toBe(true);
    expect(withDays.moreUrl).toBe(`${SITE_BASE}/workshops/with-days/`);
  });

  it('gives an experiment its own page when it has a body or embeds', () => {
    const listed = experimentItemFromDoc(
      'experiments/listed.md',
      doc({
        data: {
          date: '2024-01-01',
          name: 'Listed',
          authors: 'Ada',
          more_url: 'https://example.org/listed'
        }
      })
    );
    const withBody = experimentItemFromDoc(
      'experiments/with-body.md',
      doc({
        data: { date: '2024-01-01', name: 'Body', authors: 'Ada' },
        bodyHtml: '<p>Details.</p>'
      })
    );
    const withEmbeds = experimentItemFromDoc(
      'experiments/with-embeds.md',
      doc({
        data: {
          date: '2024-01-01',
          name: 'Embeds',
          authors: 'Ada',
          embeds: [{ title: 'Form', url: 'https://example.org/form' }]
        }
      })
    );

    expect(listed.hasSubpage).toBe(false);
    expect(listed.moreUrl).toBe('https://example.org/listed');
    expect(listed.moreIsExternal).toBe(true);
    expect(withBody.hasSubpage).toBe(true);
    expect(withBody.moreUrl).toBe(`${SITE_BASE}/experiments/with-body/`);
    expect(withEmbeds.hasSubpage).toBe(true);
    expect(withEmbeds.moreUrl).toBe(`${SITE_BASE}/experiments/with-embeds/`);
    expect(parseEmbeds([{ url: 'https://example.org/form', height: 200 }])[0]?.height).toBe(200);
  });

  it('hides a mailing list when the email is blank and builds mailto links when it is set', () => {
    expect(parseMailingList({})).toBeNull();
    expect(parseMailingList({ mailing_list_email: '' })).toBeNull();
    expect(parseMailingList({ mailing_list_email: '   ' })).toBeNull();

    const list = parseMailingList({
      mailing_list_email: 'list@example.org',
      mailing_list_name: 'NihilPlus Seminar'
    });
    expect(list?.subscribeHref).toContain('mailto:list@example.org');
    expect(decodeURIComponent(list?.unsubscribeHref ?? '')).toContain(
      'unsubscribe from the mailing list'
    );
    expect(contactPage.mailingList).not.toBeNull();
    expect(contactPage.mailingList?.subscribeHref).toMatch(/^mailto:/);
    expect(contactPage.mailingList?.unsubscribeHref).toMatch(/^mailto:/);
  });

  it('maps a news item URL without depending on live files', () => {
    const item = newsItemFromDoc(
      'news/sample.md',
      doc({
        data: { date: '2025-09-02', title: 'Sample news', url: 'assets/pdfs/sample.pdf' },
        titleHtml: 'Sample news',
        bodyHtml: '<p>Body.</p>'
      })
    );
    expect(item.formattedDate).toBe('2 September 2025');
    expect(item.url).toBe(`${SITE_BASE}/assets/pdfs/sample.pdf`);
    expect(item.isExternal).toBe(false);
  });

  it('sorts dated samples in the same order as the collections', () => {
    const older = newsItemFromDoc(
      'news/older.md',
      doc({ data: { date: '2024-01-01', title: 'Older' }, titleHtml: 'Older' })
    );
    const newer = newsItemFromDoc(
      'news/newer.md',
      doc({ data: { date: '2025-01-01', title: 'Newer' }, titleHtml: 'Newer' })
    );
    expect([older, newer].sort((a, b) => b.timestamp - a.timestamp).map((item) => item.slug)).toEqual([
      'newer',
      'older'
    ]);

    const first = seminarItemFromDoc(
      'seminars/first.md',
      doc({ data: { date: '2026-01-16 16:00', author: 'Ada', title: 'First' }, titleHtml: 'First' })
    );
    const second = seminarItemFromDoc(
      'seminars/second.md',
      doc({ data: { date: '2026-02-06 16:00', author: 'Ada', title: 'Second' }, titleHtml: 'Second' })
    );
    expect([second, first].sort((a, b) => a.timestamp - b.timestamp).map((item) => item.slug)).toEqual([
      'first',
      'second'
    ]);
  });

  it('parses a schedule day from sample frontmatter', () => {
    const days = parseWorkshopDays(
      [
        {
          label: 'Friday',
          short_label: 'Fri',
          heading: 'Talks',
          rows: [{ time: '16:00', kind: 'talk', speaker: 'Ada', title: 'Sample' }]
        }
      ],
      'seminars/sample.md'
    );
    expect(days).toHaveLength(1);
    expect(days[0]?.label).toBe('Friday');
    expect(days[0]?.rows[0]?.kind).toBe('talk');
  });

  it('marks an event past after its end, or after its start when the end is missing', () => {
    const start = '2026-11-13 16:00';
    const end = '2026-11-13 18:00';
    const startTs = formatDate(start, true, SEMINAR_TIME_ZONE).timestamp;
    const endTs = formatDate(end, true, SEMINAR_TIME_ZONE).timestamp;

    expect(eventIsPast(start, '', startTs - 1)).toBe(false);
    expect(eventIsPast(start, '', startTs)).toBe(true);
    expect(eventIsPast(start, end, startTs)).toBe(false);
    expect(eventIsPast(start, end, endTs - 1)).toBe(false);
    expect(eventIsPast(start, end, endTs)).toBe(true);

    const noonOnStartDay = Date.UTC(2026, 11, 28, 12, 0);
    expect(eventIsPast('2026-12-28', '', noonOnStartDay)).toBe(false);
    expect(eventIsPast('2026-12-27', '', noonOnStartDay)).toBe(true);
    expect(eventIsPast('2026-12-29', '', noonOnStartDay)).toBe(false);
    expect(eventIsPast('', '', noonOnStartDay)).toBe(false);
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
});

describe('live content checks', () => {
  it('loads collections without requiring them to be non-empty', () => {
    expect(Array.isArray(allNews)).toBe(true);
    expect(Array.isArray(allSeminars)).toBe(true);
    expect(Array.isArray(allPeople)).toBe(true);
    expect(Array.isArray(allExperiments)).toBe(true);
    expect(Array.isArray(allWorkshops)).toBe(true);
    expect(Array.isArray(allPublications)).toBe(true);
    expect(latestNews).toEqual(allNews.slice(0, 3));
    expect(getSeminarBySlug('non-existent-slug')).toBeUndefined();
    expect(getExperimentBySlug('non-existent-slug')).toBeUndefined();
    expect(getWorkshopBySlug('non-existent-slug')).toBeUndefined();
  });

  it('validates live dates', () => {
    for (const item of allNews) {
      assertValidDate(item.timestamp, `news "${item.slug}" (${item.date})`);
    }
    for (const item of allSeminars) {
      assertValidDate(item.timestamp, `seminar "${item.slug}" (${item.date})`);
      if (item.end) {
        assertValidDate(formatDate(item.end, true, SEMINAR_TIME_ZONE).timestamp, `seminar "${item.slug}" end (${item.end})`);
      }
      expect(item.hasSubpage).toBe(Boolean(item.abstractHtml || item.days.length > 0));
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
      }
    }
    expect(experimentPages).toEqual(allExperiments.filter((exp) => exp.hasSubpage));

    for (const w of allWorkshops) {
      assertValidDate(w.timestamp, `workshop "${w.slug}" (${w.date})`);
      if (w.end) {
        assertValidDate(formatDate(w.end, true, SEMINAR_TIME_ZONE).timestamp, `workshop "${w.slug}" end (${w.end})`);
      }
      expect(w.hasSubpage).toBe(Boolean(w.bodyHtml || w.days.length > 0));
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
      assertHtmlAssetsExist(s.titleHtml, ctx);
      assertHtmlAssetsExist(s.locationHtml, ctx);
      assertHtmlAssetsExist(s.abstractHtml, ctx);
      assertImagesHaveAlt(s.titleHtml, ctx);
      assertImagesHaveAlt(s.locationHtml, ctx);
      assertImagesHaveAlt(s.abstractHtml, ctx);
      for (const day of s.days) {
        for (const row of day.rows) {
          assertLocalAssetExists(row.linkUrl, `${ctx} row "${row.time}"`);
        }
      }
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
      media_libraries?: { default?: { config?: { slugify_filename?: boolean } } };
      collections: Array<{
        name: string;
        folder?: string;
        files?: Array<{
          name?: string;
          file: string;
          format?: string;
          fields?: Array<{ name?: string }>;
        }>;
        fields?: Array<{
          name?: string;
          widget?: string;
          time_format?: unknown;
          required?: boolean;
          picker_utc?: unknown;
          input_timezone?: unknown;
          hint?: unknown;
          fields?: unknown[];
        }>;
      }>;
    };

    expect(cfg.backend.name).toBe('github');
    expect(cfg.backend.repo).toBe('rednaw/nihilplus');
    expect(cfg.backend.base_url).toBe('https://auth.rednaw.nl');
    expect(existsSync(resolve(repoRoot, cfg.media_folder))).toBe(true);
    expect(cfg.media_libraries?.default?.config?.slugify_filename).toBe(true);

    function assertAmsterdamDatetime(fields: unknown, context: string) {
      if (!Array.isArray(fields)) return;
      for (const field of fields) {
        if (!field || typeof field !== 'object') continue;
        const item = field as {
          name?: string;
          widget?: string;
          picker_utc?: unknown;
          input_timezone?: unknown;
          hint?: unknown;
          time_format?: unknown;
          fields?: unknown;
        };
        if (item.widget === 'datetime') {
          expect(item.input_timezone, `${context}.${item.name} timezone`).toBe('Europe/Amsterdam');
          expect(item.picker_utc, `${context}.${item.name} picker_utc`).toBeUndefined();
          if (item.time_format && item.time_format !== false) {
            expect(String(item.hint ?? ''), `${context}.${item.name} hint`).toMatch(/Amsterdam time/);
          } else {
            expect(String(item.hint ?? ''), `${context}.${item.name} hint`).not.toMatch(/Amsterdam date/);
          }
        }
        assertAmsterdamDatetime(item.fields, `${context}.${item.name}`);
      }
    }

    for (const col of cfg.collections) {
      assertAmsterdamDatetime(col.fields, col.name);
    }

    for (const name of ['seminars', 'workshops'] as const) {
      const fields = cfg.collections.find((c) => c.name === name)?.fields;
      const start = fields?.find((f) => f.name === 'date');
      const end = fields?.find((f) => f.name === 'end');
      expect(start?.time_format, `${name} start should include a time`).toBe('HH:mm');
      expect(end, `${name} should have an optional end`).toBeTruthy();
      expect(end?.required).not.toBe(true);
      expect(end?.time_format, `${name} end should include a time`).toBe('HH:mm');
    }

    const pageFiles = cfg.collections.find((c) => c.name === 'pages')?.files ?? [];
    const seminarFields = pageFiles.find((f) => f.name === 'seminar')?.fields ?? [];
    const contactFields = pageFiles.find((f) => f.name === 'contact')?.fields ?? [];
    expect(pageFiles.some((f) => f.name === 'news' && f.file === 'src/content/pages/news.md')).toBe(
      true
    );
    expect(seminarFields.some((f) => f.name === 'mailing_list_email')).toBe(false);
    expect(contactFields.some((f) => f.name === 'mailing_list_email')).toBe(true);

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
