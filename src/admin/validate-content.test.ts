import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseFrontmatter } from '../lib/frontmatter.ts';
import { validatePapersFile, validateRenderedContent } from './validate-content.ts';

const contentRoot = resolve(import.meta.dirname, '../content');

function entryData(relPath: string): Record<string, unknown> {
  const source = readFileSync(resolve(contentRoot, relPath), 'utf8');
  const doc = parseFrontmatter(source, relPath);
  return { ...doc.data, body: doc.body };
}

describe('validateRenderedContent', () => {
  it('rejects the broken seminar title from the CMS check', () => {
    const result = validateRenderedContent('seminars', undefined, {
      date: '2026-11-13 16:00',
      title: '$\\frac{1$',
      body: 'Abstract.'
    });
    expect(result?.title).toMatch(/Invalid LaTeX math/);
  });

  it('accepts a seminar title and abstract with valid math', () => {
    expect(
      validateRenderedContent('seminars', undefined, {
        date: '2026-11-13 16:00',
        title: 'Notes on $\\emptyset$',
        location: 'Room [F1.15](https://example.org)',
        body: 'See $\\Diamond \\varphi$.'
      })
    ).toBeUndefined();
  });

  it('rejects invalid math in news, experiment, workshop, and page fields', () => {
    expect(
      validateRenderedContent('news', undefined, { date: '2025-09-02', title: 'Ok', body: 'Broken $\\frac{1$' })
        ?.body
    ).toMatch(/Invalid LaTeX math/);
    expect(
      validateRenderedContent('experiments', undefined, {
        date: '2024-01-01',
        summary: 'Broken $\\frac{1$',
        body: ''
      })?.summary
    ).toMatch(/Invalid LaTeX math/);
    expect(
      validateRenderedContent('workshops', undefined, {
        date: '2025-02-06',
        title: 'Ok',
        location: 'Broken $\\frac{1$',
        body: ''
      })?.location
    ).toMatch(/Invalid LaTeX math/);
    expect(
      validateRenderedContent('pages', 'home', { heading: 'Home', body: 'Broken $\\frac{1$' })?.body
    ).toMatch(/Invalid LaTeX math/);
    expect(
      validateRenderedContent('pages', 'contact', {
        columns: [{ content: 'Broken $\\frac{1$' }]
      })?.['columns.0.content']
    ).toMatch(/Invalid LaTeX math/);
  });

  it('accepts the current Markdown collections and pages', () => {
    const folders: Array<[string, string]> = [
      ['news', 'news'],
      ['seminars', 'seminars'],
      ['experiments', 'experiments'],
      ['workshops', 'workshops'],
      ['people', 'people']
    ];
    for (const [collection, folder] of folders) {
      const dir = resolve(contentRoot, folder);
      if (!existsSync(dir)) continue;
      for (const name of readdirSync(dir)) {
        if (!name.endsWith('.md')) continue;
        expect(
          validateRenderedContent(collection, undefined, entryData(`${folder}/${name}`)),
          `${folder}/${name}`
        ).toBeUndefined();
      }
    }

    for (const name of readdirSync(resolve(contentRoot, 'pages'))) {
      if (!name.endsWith('.md')) continue;
      const file = name.replace(/\.md$/, '');
      expect(
        validateRenderedContent('pages', file, entryData(`pages/${name}`)),
        `pages/${name}`
      ).toBeUndefined();
    }
  });

  it('rejects missing or invalid dates and unknown people roles', () => {
    expect(validateRenderedContent('news', undefined, { title: 'Ok', body: '' })?.date).toMatch(/required/i);
    expect(
      validateRenderedContent('seminars', undefined, { date: '2026-02-31', title: 'Ok', body: '' })?.date
    ).toMatch(/Invalid date/);
    expect(
      validateRenderedContent('workshops', undefined, {
        date: '2025-02-06',
        end: '2025-13-01',
        title: 'Ok',
        body: ''
      })?.end
    ).toMatch(/Invalid date/);
    expect(
      validateRenderedContent('news', undefined, {
        date: '2025-09-02',
        end: '2025-13-01',
        title: 'Ok',
        body: ''
      })?.end
    ).toMatch(/Invalid date/);
    expect(
      validateRenderedContent('experiments', undefined, { date: new Date('2024-01-01'), body: '' })
    ).toBeUndefined();
    expect(validateRenderedContent('people', undefined, { role: 'core', body: '' })?.role).toMatch(
      /Unknown role/
    );
    expect(validateRenderedContent('people', undefined, { role: 'alumni', body: '' })?.role).toMatch(
      /Unknown role/
    );
    expect(validateRenderedContent('people', undefined, { role: 'phd', body: '' })).toBeUndefined();
    expect(
      validateRenderedContent('people', undefined, { role: 'project-assistant', body: '' })
    ).toBeUndefined();
  });
});

describe('validatePapersFile', () => {
  it('accepts valid BibTeX from string or code-widget object', () => {
    const valid =
      '@article{doe2024,\n  author = {Alice Doe},\n  title = {Example Logic},\n  year = {2024}\n}\n';
    expect(validatePapersFile({ body: valid })).toBeUndefined();
    expect(validatePapersFile({ body: { code: valid } })).toBeUndefined();
  });

  it('allows a %-commented entry', () => {
    const source = [
      '% @article{draft2026,',
      '%   author = {Alice Doe},',
      '%   title = {Draft}',
      '% }',
      '@article{ok2025,',
      '  author = {Alice Doe},',
      '  title = {Published},',
      '  year = {2025}',
      '}'
    ].join('\n');
    expect(validatePapersFile({ body: source })).toBeUndefined();
  });

  it('still reports BibTeX parse errors', () => {
    const result = validatePapersFile({
      body: '@article{dup2024, title = {First}}\n@article{dup2024, title = {Second}}'
    });
    expect(result?.body).toMatch(/dup2024/);
    expect(result?.body).toMatch(/duplicate/i);
  });

  it('rejects an unclosed entry', () => {
    const result = validatePapersFile({ body: '@article{unclosed2024,\n  title = {Missing brace}\n' });
    expect(result?.body).toMatch(/unclosed2024/);
    expect(result?.body).toMatch(/unclosed/i);
  });

  it('rejects a missing @ before an entry', () => {
    const result = validatePapersFile({ body: 'article{noat2024,\n  title = {Missing at}\n}\n' });
    expect(result?.body).toMatch(/missing.*@|@/i);
  });

  it('rejects a publication title the site renderer cannot compile', () => {
    const result = validatePapersFile({
      body: '@article{bad2026,\n  author = {Ada},\n  title = {$\\frac$},\n  year = {2026}\n}\n'
    });
    expect(result?.body).toMatch(/bad2026/);
    expect(result?.body).toMatch(/Invalid LaTeX math/);
  });

  it('rejects a publication missing title, authors, or year', () => {
    expect(
      validatePapersFile({ body: '@article{noyear2026,\n  author = {Ada},\n  title = {Has title}\n}\n' })?.body
    ).toMatch(/missing year/);
    expect(
      validatePapersFile({ body: '@article{noauthor2026,\n  title = {Has title},\n  year = {2026}\n}\n' })?.body
    ).toMatch(/missing authors/);
    expect(
      validatePapersFile({ body: '@article{notitle2026,\n  author = {Ada},\n  year = {2026}\n}\n' })?.body
    ).toMatch(/missing title/);
  });

  it('accepts the current papers.bib file', () => {
    const source = readFileSync(resolve(contentRoot, 'papers.bib'), 'utf8');
    expect(validatePapersFile({ body: source })).toBeUndefined();
  });
});
