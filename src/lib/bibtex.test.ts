import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodeLatex, formatAuthors, parseBibtex } from './bibtex.ts';

describe('decodeLatex', () => {
  it('decodes accents, Danish o, and dashes', () => {
    expect(decodeLatex('V{\\"a}{\\"a}n{\\"a}nen')).toBe('Väänänen');
    expect(decodeLatex('Knudstorp, S\\o{}ren Brinck')).toBe('Knudstorp, Søren Brinck');
    expect(decodeLatex('1--60')).toBe('1–60');
  });
});

describe('formatAuthors', () => {
  it('formats 1, 2, and 3+ authors', () => {
    expect(formatAuthors(['Maria Aloni'])).toBe('Maria Aloni');
    expect(formatAuthors(['Maria Aloni', 'Fan Yang'])).toBe('Maria Aloni and Fan Yang');
    expect(formatAuthors(['A', 'B', 'C'])).toBe('A, B, and C');
  });
});

describe('parseBibtex on src/content/papers.bib', () => {
  const source = readFileSync(new URL('../content/papers.bib', import.meta.url), 'utf8');
  const entries = parseBibtex(source);

  it('parses all 29 entries with titles and years', () => {
    expect(entries).toHaveLength(29);
    for (const entry of entries) {
      expect(entry.title.length).toBeGreaterThan(0);
      expect(entry.year).toBeGreaterThanOrEqual(2016);
      expect(entry.authors.length).toBeGreaterThan(0);
    }
  });

  it('decodes LaTeX author names and normalizes DOIs and BibBase URLs', () => {
    const knud = entries.find((e) => e.key === 'knudstorp2023a');
    expect(knud?.authors).toEqual(['Søren Brinck Knudstorp']);
    expect(knud?.doi).toBe('https://doi.org/10.1007/s10992-023-09724-5');

    const bott = entries.find(
      (e) => e.key === 'Bott_Schlotterbeck_Klochowicz_Ramotowska_Aloni_2025'
    );
    expect(bott?.doi).toBe('https://doi.org/10.18148/sub/2025.v29.1206');

    const pinton = entries.find((e) => e.key === 'PintonAloni2022');
    expect(pinton?.urlPaper).toBe('https://www.marialoni.org/resources/PintonAloni2022.pdf');
    expect(pinton?.urlSlides).toBe('https://www.marialoni.org/resources/SuB22.pdf');

    const yang = entries.find((e) => e.key === 'yang2017propositional');
    expect(yang?.authors).toEqual(['Fan Yang', 'Jouko Väänänen']);
  });
});
