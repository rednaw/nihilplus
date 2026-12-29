import { describe, expect, it } from 'vitest';
import { renderInlineMarkdown, renderMarkdown } from './markdown.ts';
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
    expect(plainText('Example <strong>S</strong> is Decidable')).toBe(
      'Example S is Decidable'
    );
  });

  it('turns dollar math and KaTeX HTML into linear Unicode', () => {
    expect(plainText('On $\\frac{1}{2}$ and $\\emptyset$')).toBe('On 1/2 and ∅');
    expect(plainText(renderInlineMarkdown('On $\\frac{1}{2}$ and $\\emptyset$'))).toBe(
      'On 1/2 and ∅'
    );
    expect(plainText('$x^2$, $a_1$, and $\\sqrt{2}$')).toBe('x², a₁, and √2');
    expect(plainText('$\\frac{a+b}{c}$')).toBe('(a+b)/c');
  });
});

describe('metaDescription', () => {
  it('uses linear Unicode for math in rendered HTML', () => {
    expect(metaDescription(renderMarkdown('See $\\frac{1}{2}$ and $\\emptyset$.'))).toBe(
      'See 1/2 and ∅.'
    );
  });
});
