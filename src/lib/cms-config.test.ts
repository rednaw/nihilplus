import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';

describe('repo and CMS config', () => {
  it('validates static/admin/config.yml syntax, collections, and media folders', () => {
    const repoRoot = resolve(import.meta.dirname, '../..');
    const configPath = resolve(repoRoot, 'static/admin/config.yml');
    expect(existsSync(configPath)).toBe(true);
    const adminHtml = readFileSync(resolve(repoRoot, 'static/admin/index.html'), 'utf8');
    expect(adminHtml).toContain('src="./cms.js"');
    expect(adminHtml).toContain('http-equiv="Content-Security-Policy"');
    expect(adminHtml).toMatch(/script-src 'self' https:\/\/unpkg\.com/);
    expect(adminHtml).not.toMatch(/script-src[^;]*unsafe-inline/);
    expect(adminHtml).toMatch(/style-src[^;]*\bblob:/);

    const cfg = parseYaml(readFileSync(configPath, 'utf8')) as {
      backend: { name: string; repo: string; branch: string; base_url: string };
      media_folder: string;
      public_folder?: string;
      media_libraries?: { default?: { config?: { slugify_filename?: boolean } } };
      asset_collections?: Array<{
        name: string;
        media_folder: string;
        public_folder?: string;
      }>;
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
    expect(cfg.public_folder?.startsWith('/')).toBe(true);
    expect(cfg.asset_collections?.map((c) => c.name)).toEqual([
      'people',
      'logos',
      'site',
      'slides'
    ]);
    for (const assetCollection of cfg.asset_collections ?? []) {
      const rel = assetCollection.media_folder.replace(/^\/+/, '');
      expect(existsSync(resolve(repoRoot, rel)), `Missing asset collection folder "${rel}"`).toBe(
        true
      );
    }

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

    const newsFields = cfg.collections.find((c) => c.name === 'news')?.fields;
    const newsStart = newsFields?.find((f) => f.name === 'date');
    const newsEnd = newsFields?.find((f) => f.name === 'end');
    expect(newsStart?.time_format, 'news date should be date-only').toBe(false);
    expect(newsEnd, 'news should have an optional end').toBeTruthy();
    expect(newsEnd?.required).not.toBe(true);
    expect(newsEnd?.time_format, 'news end should be date-only').toBe(false);

    const seminarDate = cfg.collections.find((c) => c.name === 'seminars')?.fields?.find((f) => f.name === 'date');
    expect(seminarDate?.time_format, 'seminars date should include a time').toBe('HH:mm');
    expect(cfg.collections.find((c) => c.name === 'seminars')?.fields?.some((f) => f.name === 'end')).toBe(
      false
    );

    const eventFields = cfg.collections.find((c) => c.name === 'events')?.fields;
    const eventStart = eventFields?.find((f) => f.name === 'date');
    const eventEnd = eventFields?.find((f) => f.name === 'end');
    expect(eventStart?.time_format, 'events start should include a time').toBe('HH:mm');
    expect(eventEnd, 'events should have an optional end').toBeTruthy();
    expect(eventEnd?.required).not.toBe(true);
    expect(eventEnd?.time_format, 'events end should include a time').toBe('HH:mm');

    const seminarCmsFields = cfg.collections.find((c) => c.name === 'seminars')?.fields;
    const seminarLocation = seminarCmsFields?.find((f) => f.name === 'location');
    const seminarMeeting = seminarCmsFields?.find((f) => f.name === 'meeting_link');
    expect(seminarLocation?.required).toBe(true);
    expect(seminarMeeting).toBeTruthy();
    expect(seminarMeeting?.required).not.toBe(true);

    const pageFiles = cfg.collections.find((c) => c.name === 'pages')?.files ?? [];
    const homeFields = pageFiles.find((f) => f.name === 'home')?.fields ?? [];
    const seminarFields = pageFiles.find((f) => f.name === 'seminar')?.fields ?? [];
    const contactFields = pageFiles.find((f) => f.name === 'contact')?.fields ?? [];
    expect(homeFields.some((f) => f.name === 'subtitle')).toBe(true);
    expect(homeFields.some((f) => f.name === 'description_heading')).toBe(true);
    expect(homeFields.some((f) => f.name === 'news_heading')).toBe(true);
    expect(pageFiles.some((f) => f.name === 'news' && f.file === 'src/content/pages/news.md')).toBe(
      true
    );
    expect(seminarFields.some((f) => f.name === 'mailing_list_email')).toBe(true);
    expect(contactFields.some((f) => f.name === 'mailing_list_email')).toBe(false);
    expect(pageFiles.some((f) => f.name === 'footer' && f.file === 'src/content/pages/footer.md')).toBe(
      true
    );

    const collectionNames = cfg.collections.map((c) => c.name);
    expect(collectionNames).toEqual(
      expect.arrayContaining([
        'news',
        'seminars',
        'events',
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
        const field = f as { media_folder?: string; public_folder?: string; fields?: unknown[] };
        if (field.media_folder) {
          const rel = field.media_folder.replace(/^\/+/, '');
          expect(existsSync(resolve(repoRoot, rel)), `Missing media_folder "${rel}"`).toBe(true);
        }
        if (field.public_folder) {
          expect(field.public_folder.startsWith('/'), `public_folder "${field.public_folder}"`).toBe(
            true
          );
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
          checkMediaFolders(fileEntry.fields);
        }
      }
      checkMediaFolders(col.fields);
    }
  });
});
