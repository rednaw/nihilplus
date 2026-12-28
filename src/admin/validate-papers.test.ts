import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { validatePapersBib } from './validate-papers.ts';

describe('validatePapersBib', () => {
  it('accepts valid BibTeX from string or code-widget object', () => {
    const valid = '@article{aloni2024,\n  author = {Maria Aloni},\n  title = {Neglect-zero}\n}\n';
    expect(validatePapersBib({ body: valid })).toBeUndefined();
    expect(validatePapersBib({ body: { code: valid } })).toBeUndefined();
  });

  it('accepts the real src/content/papers.bib file', () => {
    const source = readFileSync(new URL('../content/papers.bib', import.meta.url), 'utf8');
    expect(validatePapersBib({ body: source })).toBeUndefined();
  });

  it('allows a %-commented entry', () => {
    const source = [
      '% @article{draft2026,',
      '%   author = {Maria Aloni},',
      '%   title = {Draft}',
      '% }',
      '@article{ok2025,',
      '  author = {Maria Aloni},',
      '  title = {Published}',
      '}'
    ].join('\n');
    expect(validatePapersBib({ body: source })).toBeUndefined();
  });

  it('rejects a duplicate key', () => {
    const source = [
      '@article{dup2024, title = {First}}',
      '@article{dup2024, title = {Second}}'
    ].join('\n');
    const result = validatePapersBib({ body: source });
    expect(result?.body).toMatch(/dup2024/);
    expect(result?.body).toMatch(/duplicate/i);
  });

  it('rejects an unclosed entry', () => {
    const source = '@article{unclosed2024,\n  title = {Missing brace}\n';
    const result = validatePapersBib({ body: source });
    expect(result?.body).toMatch(/unclosed2024/);
    expect(result?.body).toMatch(/unclosed/i);
  });

  it('rejects a missing @ before an entry', () => {
    const source = 'article{noat2024,\n  title = {Missing at}\n}\n';
    const result = validatePapersBib({ body: source });
    expect(result?.body).toMatch(/missing.*@|@/i);
  });
});
