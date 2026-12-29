import { readdirSync, readFileSync } from 'node:fs';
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
      title: '$\\frac{1$',
      body: 'Abstract.'
    });
    expect(result?.title).toMatch(/Invalid LaTeX math/);
  });

  it('accepts a seminar title and abstract with valid math', () => {
    expect(
      validateRenderedContent('seminars', undefined, {
        title: 'Notes on $\\emptyset$',
        location: 'Room [F1.15](https://example.org)',
        body: 'See $\\Diamond \\varphi$.'
      })
    ).toBeUndefined();
  });

  it('rejects invalid math in news, experiment, workshop, and page fields', () => {
    expect(validateRenderedContent('news', undefined, { title: 'Ok', body: 'Broken $\\frac{1$' })?.body).toMatch(
      /Invalid LaTeX math/
    );
    expect(
      validateRenderedContent('experiments', undefined, { summary: 'Broken $\\frac{1$', body: '' })?.summary
    ).toMatch(/Invalid LaTeX math/);
    expect(
      validateRenderedContent('workshops', undefined, {
        location: 'Ok',
        registration_note: 'Broken $\\frac{1$'
      })?.registration_note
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
      for (const name of readdirSync(resolve(contentRoot, folder))) {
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
});

describe('validatePapersFile', () => {
  it('still reports BibTeX parse errors', () => {
    const result = validatePapersFile({ body: '@article{dup2024, title = {First}}\n@article{dup2024, title = {Second}}' });
    expect(result?.body).toMatch(/dup2024/);
  });

  it('rejects a publication title the site renderer cannot compile', () => {
    const result = validatePapersFile({
      body: '@article{bad2026,\n  author = {Ada},\n  title = {$\\frac$},\n  year = {2026}\n}\n'
    });
    expect(result?.body).toMatch(/bad2026/);
    expect(result?.body).toMatch(/Invalid LaTeX math/);
  });

  it('accepts the current papers.bib file', () => {
    const source = readFileSync(resolve(contentRoot, 'papers.bib'), 'utf8');
    expect(validatePapersFile({ body: source })).toBeUndefined();
  });
});
