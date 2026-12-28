import { describe, expect, it } from 'vitest';
import { metaDescription, plainText } from './seo.ts';

describe('metaDescription', () => {
  it('strips tags and collapses whitespace', () => {
    expect(metaDescription('<p>People often <em>reason</em> contrary.</p>')).toBe(
      'People often reason contrary.'
    );
  });

  it('falls back when the source is empty', () => {
    expect(metaDescription('   ', 'Fallback text')).toBe('Fallback text');
  });

  it('clips long descriptions on a word boundary', () => {
    const source = `${'word '.repeat(40)}end`;
    const description = metaDescription(source);
    expect(description.endsWith('…')).toBe(true);
    expect(description.length).toBeLessThanOrEqual(160);
  });
});

describe('plainText', () => {
  it('returns title text without markup', () => {
    expect(plainText('Relevant <strong>S</strong> is Undecidable')).toBe(
      'Relevant S is Undecidable'
    );
  });
});
