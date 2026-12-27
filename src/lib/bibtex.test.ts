import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  decodeLatex,
  formatAuthors,
  parseBibtex,
  parseBibtexWithDiagnostics
} from './bibtex.ts';

describe('decodeLatex', () => {
  it('decodes accents, Danish o, and dashes while preserving math braces', () => {
    expect(decodeLatex('V{\\"a}{\\"a}n{\\"a}nen')).toBe('Väänänen');
    expect(decodeLatex('Knudstorp, S\\o{}ren Brinck')).toBe('Knudstorp, Søren Brinck');
    expect(decodeLatex('1--60')).toBe('1–60');
    expect(decodeLatex('On {Neglect-Zero} in $\\mathbf{BSML}$ and $x^{10}$')).toBe(
      'On Neglect-Zero in $\\mathbf{BSML}$ and $x^{10}$'
    );
  });
});

describe('formatAuthors', () => {
  it('formats 1, 2, and 3+ authors', () => {
    expect(formatAuthors([])).toBe('');
    expect(formatAuthors(['Maria Aloni'])).toBe('Maria Aloni');
    expect(formatAuthors(['Maria Aloni', 'Fan Yang'])).toBe('Maria Aloni and Fan Yang');
    expect(formatAuthors(['A', 'B', 'C'])).toBe('A, B, and C');
  });
});

describe('parseBibtex', () => {
  it('decodes LaTeX author names, quotes, bare numbers, DOIs, and BibBase URLs', () => {
    const sample = `
% comment @article{ignored, title={Nope}}
@article{knudstorp2023a,
  author = "Knudstorp, S\\o{}ren Brinck and V{\\"a}{\\"a}n{\\"a}nen, Jouko",
  title = {Modal Logic},
  journal = {Journal of Philosophical Logic},
  year = 2023,
  doi = {10.1007/s10992-023-09724-5},
  url_Paper = {https://example.org/paper.pdf},
  url_Slides = {https://example.org/slides.pdf},
  url_Link = {https://doi.org/10.1007/s10992-023-09724-5}
}
`;
    const entries = parseBibtex(sample);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      key: 'knudstorp2023a',
      type: 'article',
      title: 'Modal Logic',
      authors: ['Søren Brinck Knudstorp', 'Jouko Väänänen'],
      year: 2023,
      venue: 'Journal of Philosophical Logic',
      doi: 'https://doi.org/10.1007/s10992-023-09724-5',
      urlPaper: 'https://example.org/paper.pdf',
      urlSlides: 'https://example.org/slides.pdf',
      urlLink: ''
    });
  });

  it('reports line and key diagnostics for malformed BibTeX', () => {
    const unclosed = `@article{broken2026,\n  title = {Missing brace\n`;
    expect(parseBibtexWithDiagnostics(unclosed).diagnostics).toEqual([
      {
        line: 1,
        key: 'broken2026',
        message: 'Unclosed @article entry (missing closing "}")'
      }
    ]);

    const duplicateAndBadField = [
      '@article{dup2026,',
      '  title = {First},',
      '  year = {2026}',
      '}',
      '@article{dup2026,',
      '  title {Missing equals},',
      '  year = {2026}',
      '}'
    ].join('\n');
    const res = parseBibtexWithDiagnostics(duplicateAndBadField);
    expect(res.diagnostics).toEqual([
      {
        line: 5,
        key: 'dup2026',
        message: 'Duplicate citation key "dup2026" (first defined on line 1)'
      },
      {
        line: 6,
        key: 'dup2026',
        message: 'Expected "=" after field "title"'
      }
    ]);

    const missingComma = '@article{nocomma}';
    expect(parseBibtexWithDiagnostics(missingComma).diagnostics).toEqual([
      {
        line: 1,
        message: 'Missing comma after citation key in @article entry'
      }
    ]);

    const emptyKey = '@article{, title = {No Key}}';
    expect(parseBibtexWithDiagnostics(emptyKey).diagnostics).toEqual([
      {
        line: 1,
        message: 'Empty citation key in @article entry'
      }
    ]);

    const unclosedQuote = '@article{q2026,\n  title = "unterminated\n}';
    expect(parseBibtexWithDiagnostics(unclosedQuote).diagnostics).toEqual([
      {
        line: 2,
        key: 'q2026',
        message: 'Unclosed quote in field "title"'
      }
    ]);
  });
});

describe('src/content/papers.bib invariants', () => {
  const source = readFileSync(new URL('../content/papers.bib', import.meta.url), 'utf8');
  const { entries, diagnostics } = parseBibtexWithDiagnostics(source);

  it('has zero BibTeX parse or duplicate-key diagnostics', () => {
    expect(diagnostics).toEqual([]);
  });

  it('contains valid entries with key, title, authors, and 4-digit year', () => {
    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) {
      expect(entry.key.length, 'BibTeX entry missing citation key').toBeGreaterThan(0);
      expect(entry.title.length, `BibTeX [${entry.key}] missing title`).toBeGreaterThan(0);
      expect(entry.authors.length, `BibTeX [${entry.key}] missing authors`).toBeGreaterThan(0);
      expect(
        entry.year,
        `BibTeX [${entry.key}] missing valid 4-digit year`
      ).toBeGreaterThanOrEqual(1900);
    }
  });
});
