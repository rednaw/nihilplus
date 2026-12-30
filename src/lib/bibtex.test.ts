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
    expect(decodeLatex('B{\\"a}{\\"a}z{\\"a}')).toBe('Bääzä');
    expect(decodeLatex('Example, F\\o{}o Bar')).toBe('Example, Føo Bar');
    expect(decodeLatex('1--60')).toBe('1–60');
    expect(decodeLatex('On {Example-Zero} in $\\mathbf{XYZ}$ and $x^{10}$')).toBe(
      'On Example-Zero in $\\mathbf{XYZ}$ and $x^{10}$'
    );
  });

  it('unwraps \\emph{x} and other text formatting commands, including nested braces and math', () => {
    expect(decodeLatex('Sample \\emph{Foo}-Widgets')).toBe('Sample Foo-Widgets');
    expect(decodeLatex('\\emph{You} and {\\em I} in \\textbf{modal} \\textit{logic}')).toBe(
      'You and I in modal logic'
    );
    expect(decodeLatex('\\emph{F{\\"o}obar} and \\emph{on $\\phi$}')).toBe(
      'Föobar and on $\\phi$'
    );
  });

  it('decodes standard accents and escaped punctuation', () => {
    expect(decodeLatex("Caf\\'e and \\v{S}oo\\'{i} and \\'{\\i}")).toBe('Café and Šooí and í');
    expect(decodeLatex('Thought \\& Culture: 100\\% at \\$5 \\#1 \\{a\\}')).toBe(
      'Thought & Culture: 100% at $5 #1 {a}'
    );
  });

  it('throws a clear error on unknown LaTeX commands outside math', () => {
    expect(() => decodeLatex('A \\foobar{test} title')).toThrow(
      'Unknown LaTeX command "\\foobar"'
    );
    expect(() => decodeLatex('See \\cite{doe2022}')).toThrow('Unknown LaTeX command "\\cite"');
    expect(() => decodeLatex('Trailing \\')).toThrow('Unknown LaTeX command "\\"');
  });
});

describe('formatAuthors', () => {
  it('formats 1, 2, and 3+ authors', () => {
    expect(formatAuthors([])).toBe('');
    expect(formatAuthors(['Alice Doe'])).toBe('Alice Doe');
    expect(formatAuthors(['Alice Doe', 'Bob Roe'])).toBe('Alice Doe and Bob Roe');
    expect(formatAuthors(['A', 'B', 'C'])).toBe('A, B, and C');
  });
});

describe('parseBibtex', () => {
  it('decodes LaTeX author names, quotes, bare numbers, DOIs, and BibBase URLs', () => {
    const sample = `
% comment @article{ignored, title={Nope}}
@article{example2023a,
  author = "Example, F\\o{}o Bar and B{\\"a}{\\"a}z{\\"a}, Ada",
  title = {Example Logic},
  journal = {Journal of Example Logic},
  year = 2023,
  doi = {10.1234/example-2023-0001},
  url_Paper = {https://example.org/paper.pdf},
  url_Slides = {https://example.org/slides.pdf},
  url_Link = {https://doi.org/10.1234/example-2023-0001}
}
`;
    const entries = parseBibtex(sample);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      key: 'example2023a',
      type: 'article',
      title: 'Example Logic',
      authors: ['Føo Bar Example', 'Ada Bääzä'],
      year: 2023,
      venue: 'Journal of Example Logic',
      doi: 'https://doi.org/10.1234/example-2023-0001',
      urlPaper: 'https://example.org/paper.pdf',
      urlSlides: 'https://example.org/slides.pdf',
      urlLink: ''
    });
  });

  it('expands @string macros, built-in months, and # concatenation', () => {
    const sample = `
@STRING{exm = {EXM}}
@string(uni = exm # ", Example University")
@string{jel = "Journal of " # {Example Logic}}

@article{macro2026,
  author = {Alice Doe},
  title = "Part 1: " # {Part 2},
  journal = JEL,
  publisher = uni,
  month = jun,
  year = 2026,
  url_Link = {https://example.org/page#section}
}
`;
    const res = parseBibtexWithDiagnostics(sample);
    expect(res.diagnostics).toEqual([]);
    expect(res.entries).toHaveLength(1);
    expect(res.entries[0]).toMatchObject({
      key: 'macro2026',
      title: 'Part 1: Part 2',
      venue: 'Journal of Example Logic',
      publisher: 'EXM, Example University',
      month: 'June',
      year: 2026,
      urlLink: 'https://example.org/page#section'
    });
  });

  it('reports undefined @string macros and dangling # concatenation', () => {
    const sample = [
      '@article{badmacro,',
      '  title = {Title},',
      '  journal = missing_macro,',
      '  publisher = "EXM" #',
      '}'
    ].join('\n');
    const res = parseBibtexWithDiagnostics(sample);
    expect(res.diagnostics).toEqual([
      {
        line: 3,
        key: 'badmacro',
        message: 'Undefined @string macro "missing_macro" in field "journal"'
      },
      {
        line: 4,
        key: 'badmacro',
        message: 'Expected value after "#" in field "publisher"'
      }
    ]);
  });

  it('handles corporate braced names ({Alpha and Beta Press}) and 3-part names (Doe, Jr., Jane)', () => {
    const sample = `
@book{names2026,
  author = {{Alpha and Beta Press} and Doe, Jr., Jane and {ACME, Inc.} and van der Foo, III, Alex},
  editor = {{Institute for Widgets and Gadgets} and Roe, Bob},
  title = {Names in BibTeX},
  year = {2026}
}
`;
    const res = parseBibtexWithDiagnostics(sample);
    expect(res.diagnostics).toEqual([]);
    expect(res.entries[0].authors).toEqual([
      'Alpha and Beta Press',
      'Jane Doe, Jr.',
      'ACME, Inc.',
      'Alex van der Foo, III'
    ]);
    expect(res.entries[0].editors).toEqual([
      'Institute for Widgets and Gadgets',
      'Bob Roe'
    ]);
  });

  it('decodes \\_ and LaTeX escapes in URL and DOI fields while keeping -- and %20 intact', () => {
    const sample = `
@article{urls2026,
  author = {Alice Doe},
  title = {Escaped URLs},
  year = {2026},
  doi = {10.1234/example-2026-0001\\_1},
  url_Paper = {https://example.org/my\\_paper--v2%20final.pdf},
  url_Link = {https://example.org/a\\_b\\&c=1\\#top},
  url_Slides = {\\url{https://example.org/talk\\_slides.pdf}}
}
`;
    const res = parseBibtexWithDiagnostics(sample);
    expect(res.diagnostics).toEqual([]);
    expect(res.entries[0]).toMatchObject({
      doi: 'https://doi.org/10.1234/example-2026-0001_1',
      urlPaper: 'https://example.org/my_paper--v2%20final.pdf',
      urlLink: 'https://example.org/a_b&c=1#top',
      urlSlides: 'https://example.org/talk_slides.pdf'
    });
  });

  it('handles standard % comments, commented-out entries, and % inside fields on the same line as @', () => {
    const sample = [
      '% @article{commentedOut,',
      '%   author = {Alice Doe},',
      '%   title = {Hidden entry},',
      '%   year = {2024}',
      '% }',
      '@article{first, title={100% pure}, year={2025}} @article{second, title="50% split", year={2026}}',
      '@article{withInternalComments,',
      '  % author = {Old Author},',
      '  author = {Alice Doe}, % inline comment',
      '  title = {Kept},',
      '  year = 2026 % trailing comment',
      '}'
    ].join('\n');
    const res = parseBibtexWithDiagnostics(sample);
    expect(res.diagnostics).toEqual([]);
    expect(res.entries.map((e) => ({ key: e.key, title: e.title, year: e.year }))).toEqual([
      { key: 'first', title: '100% pure', year: 2025 },
      { key: 'second', title: '50% split', year: 2026 },
      { key: 'withInternalComments', title: 'Kept', year: 2026 }
    ]);
  });

  it('reports a diagnostic when an entry-like line is missing "@"', () => {
    const sample = [
      '% inproceedings{commentedMissingAt, title={Ignored}}',
      'inproceedings{Doe2019,',
      '  author = {Alice Doe},',
      '  title = {Missing at sign},',
      '  year = {2019}',
      '}',
      '',
      'article{,',
      '  title = {}',
      '}',
      '',
      '@article{valid2026,',
      '  author = {Alice Doe},',
      '  title = {Still parsed},',
      '  year = {2026}',
      '}'
    ].join('\n');
    const res = parseBibtexWithDiagnostics(sample);
    expect(res.diagnostics).toEqual([
      {
        line: 2,
        key: 'Doe2019',
        message: 'Missing "@" before entry type "inproceedings"'
      },
      {
        line: 8,
        message: 'Missing "@" before entry type "article"'
      }
    ]);
    expect(res.entries.map((e) => e.key)).toEqual(['valid2026']);
  });

  it('reports diagnostics for unknown LaTeX commands in fields and URLs', () => {
    const sample = [
      '@article{badlatex2026,',
      '  author = {Alice \\badauthor{Doe}},',
      '  title = {Logic with \\unknowncmd{x} and $\\mathbf{XYZ}$},',
      '  url_Paper = {https://example.org/\\badurl{x}.pdf},',
      '  year = {2026}',
      '}'
    ].join('\n');
    const res = parseBibtexWithDiagnostics(sample);
    expect(res.diagnostics).toEqual([
      {
        line: 2,
        key: 'badlatex2026',
        message: 'Unknown LaTeX command "\\badauthor" in field "author"'
      },
      {
        line: 3,
        key: 'badlatex2026',
        message: 'Unknown LaTeX command "\\unknowncmd" in field "title"'
      },
      {
        line: 4,
        key: 'badlatex2026',
        message: 'Unknown LaTeX command "\\badurl" in field "url_paper"'
      }
    ]);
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

  it('parses @comment(...) entries and escaped braces inside values', () => {
    const sample = [
      '@comment(ignored { brace)',
      '@article{escaped2026,',
      '  title = {Set \\{A\\} and \\} leftover},',
      '  year = {2026}',
      '}'
    ].join('\n');
    const res = parseBibtexWithDiagnostics(sample);
    expect(res.diagnostics).toEqual([]);
    expect(res.entries).toHaveLength(1);
    expect(res.entries[0].title).toBe('Set {A} and } leftover');
  });

  it('reports trailing empty fields and duplicate field names', () => {
    const trailing = '@article{empty2026,\n  title =\n}';
    expect(parseBibtexWithDiagnostics(trailing).diagnostics).toEqual([
      {
        line: 2,
        key: 'empty2026',
        message: 'Missing value in field "title"'
      }
    ]);

    const duplicate = [
      '@article{dupfield2026,',
      '  title = {First},',
      '  title = {Second},',
      '  year = {2026}',
      '}'
    ].join('\n');
    const res = parseBibtexWithDiagnostics(duplicate);
    expect(res.diagnostics).toEqual([
      {
        line: 3,
        key: 'dupfield2026',
        message: 'Duplicate field "title"'
      }
    ]);
    expect(res.entries[0].title).toBe('Second');
  });

  it('falls back venue to institution or howpublished', () => {
    const tech = parseBibtex(
      '@techreport{rep2026, title={Report}, institution={Example Lab}, year={2026}}'
    );
    expect(tech[0].venue).toBe('Example Lab');
    const misc = parseBibtex(
      '@misc{note2026, title={Note}, howpublished={Online note}, year={2026}}'
    );
    expect(misc[0].venue).toBe('Online note');
  });

  it('keeps currency-like dollar spans out of math, matching Markdown', () => {
    expect(decodeLatex('Costs $5 and $10')).toBe('Costs $5 and $10');
    expect(decodeLatex('On $\\mathbf{XYZ}$ and $x^{10}$')).toBe('On $\\mathbf{XYZ}$ and $x^{10}$');
  });
});

describe('src/content/papers.bib invariants', () => {
  const source = readFileSync(new URL('../content/papers.bib', import.meta.url), 'utf8');
  const { entries, diagnostics } = parseBibtexWithDiagnostics(source);

  it('has zero BibTeX parse or duplicate-key diagnostics', () => {
    expect(diagnostics).toEqual([]);
  });

  it('contains valid entries with key, title, authors, and 4-digit year', () => {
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
