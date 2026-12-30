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

    const seminarDate = cfg.collections.find((c) => c.name === 'seminars')?.fields?.find((f) => f.name === 'date');
    expect(seminarDate?.time_format, 'seminars date should include a time').toBe('HH:mm');
    expect(cfg.collections.find((c) => c.name === 'seminars')?.fields?.some((f) => f.name === 'end')).toBe(
      false
    );

    const workshopFields = cfg.collections.find((c) => c.name === 'workshops')?.fields;
    const workshopStart = workshopFields?.find((f) => f.name === 'date');
    const workshopEnd = workshopFields?.find((f) => f.name === 'end');
    expect(workshopStart?.time_format, 'workshops start should include a time').toBe('HH:mm');
    expect(workshopEnd, 'workshops should have an optional end').toBeTruthy();
    expect(workshopEnd?.required).not.toBe(true);
    expect(workshopEnd?.time_format, 'workshops end should include a time').toBe('HH:mm');

    const seminarCmsFields = cfg.collections.find((c) => c.name === 'seminars')?.fields;
    const seminarLocation = seminarCmsFields?.find((f) => f.name === 'location');
    const seminarMeeting = seminarCmsFields?.find((f) => f.name === 'meeting_link');
    expect(seminarLocation?.required).toBe(true);
    expect(seminarMeeting).toBeTruthy();
    expect(seminarMeeting?.required).not.toBe(true);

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
