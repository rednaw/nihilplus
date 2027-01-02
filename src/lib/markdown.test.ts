import { describe, expect, it } from 'vitest';
import { renderInlineMarkdown, renderMarkdown, renderMathInText } from './markdown.ts';

describe('renderMarkdown and renderInlineMarkdown with KaTeX', () => {
  it('renders inline LaTeX math without mangling underscores', () => {
    const html = renderMarkdown('Consider $a_1 + a_2 = \\emptyset$ and $\\Diamond_i \\varphi$.');
    expect(html).toContain('class="katex"');
    expect(html).not.toContain('<em>');
    expect(html).toContain('∅');
  });

  it('renders block and inline display math with KaTeX', () => {
    const block = renderMarkdown('Intro\n\n$$\n\\Box \\varphi \\to \\Diamond \\varphi\n$$\n\nOutro');
    expect(block).toContain('class="katex-display"');
    expect(block).toContain('<p>Intro</p>');
    expect(block).toContain('<p>Outro</p>');

    const inlineDisplay = renderInlineMarkdown('Formula $$p \\lor q$$ here');
    expect(inlineDisplay).toContain('class="katex-display"');
  });

  it('leaves currency, escaped dollar signs, and code spans untouched', () => {
    const currency = renderMarkdown('Costs $5 and $10, or \\$x\\$.');
    expect(currency).not.toContain('class="katex"');
    expect(currency).toContain('$5 and $10');
    expect(currency).toContain('$x$');

    const code = renderMarkdown('Use `$a + b$` or:\n\n```\n$$x + y$$\n```');
    expect(code).not.toContain('class="katex"');
    expect(code).toContain('<code>$a + b$</code>');
  });

  it('rewrites relative asset URLs in block and inline markdown', () => {
    expect(renderMarkdown('[Slides](assets/slides/talk.pdf)', '/base')).toContain(
      'href="/base/assets/slides/talk.pdf"'
    );
    expect(renderInlineMarkdown('<img src="assets/images/pic.jpg">', '/base')).toContain(
      'src="/base/assets/images/pic.webp"'
    );
    expect(renderMarkdown('![Logo](/assets/logos/uva.png)', '/nihilplus')).toContain(
      'src="/nihilplus/assets/logos/uva.webp"'
    );
    expect(renderMarkdown('![Icon](/assets/site/favicon.png)', '/nihilplus')).toContain(
      'src="/nihilplus/assets/site/favicon.png"'
    );
  });

  it('prefixes root-relative links and does not double-prefix', () => {
    expect(renderMarkdown('[Event](/events/nihil/)', '/nihilplus')).toContain(
      'href="/nihilplus/events/nihil/"'
    );
    expect(renderMarkdown('[Event](/nihilplus/events/nihil/)', '/nihilplus')).toContain(
      'href="/nihilplus/events/nihil/"'
    );
    expect(renderMarkdown('[Event](/nihilplus/events/nihil/)', '/nihilplus')).not.toContain(
      '/nihilplus/nihilplus/'
    );
    expect(renderInlineMarkdown('<a href="/people/">People</a>', '/nihilplus')).toContain(
      'href="/nihilplus/people/"'
    );
    expect(renderMarkdown('[Out](https://example.com/x)', '/nihilplus')).toContain(
      'href="https://example.com/x"'
    );
  });

  it('throws an actionable error on invalid LaTeX math', () => {
    expect(() => renderMarkdown('Broken $\\frac{1$ math')).toThrow(/Invalid LaTeX math/);
  });

  it('keeps a two-row aligned block intact', () => {
    const html = renderMarkdown(
      '$$\n\\begin{aligned}\na &= b \\\\\nc &= d\n\\end{aligned}\n$$'
    );
    expect(html).toContain('class="katex-display"');
    expect(html).toContain('\\begin{aligned}\na &amp;= b \\\\\nc &amp;= d\n\\end{aligned}');
    expect((html.match(/<mtr>/g) ?? []).length).toBe(2);
  });

  it('keeps trailing-backslash hard line breaks', () => {
    expect(renderMarkdown('Ada Example\\\nAssociate Professor')).toBe(
      '<p>Ada Example<br>Associate Professor</p>'
    );
    expect(renderMarkdown('Ada Example\\  \nAssociate Professor')).toContain('<br>');
  });

  it('does not join paragraphs after a trailing backslash', () => {
    const html = renderMarkdown('First\\\n\nSecond');
    expect(html).toContain('<p>First');
    expect(html).toContain('<p>Second</p>');
    expect(html).not.toBe('<p>First<br>Second</p>');
  });

  it('keeps trailing-backslash hard breaks across CRLF', () => {
    expect(renderMarkdown('Ada Example\\\r\nAssociate Professor')).toBe(
      '<p>Ada Example<br>Associate Professor</p>'
    );
  });

  it('leaves hard-break backslashes inside fenced and inline code', () => {
    const fenced = renderMarkdown('```\nAda Example\\\nAssociate Professor\n```');
    expect(fenced).toContain('Ada Example\\');
    expect(fenced).not.toContain('<br>');

    const tilde = renderMarkdown('~~~\nAda Example\\\nAssociate Professor\n~~~');
    expect(tilde).toContain('Ada Example\\');
    expect(tilde).not.toContain('<br>');

    const inline = renderMarkdown('Use `Ada Example\\\nAssociate` then more');
    expect(inline).toContain('Ada Example\\');
    expect(inline).not.toContain('<br>');
  });
});

describe('renderMathInText', () => {
  it('renders inline/display math and HTML-escapes surrounding text', () => {
    const html = renderMathInText('On <BSML> & $\\mathbf{BSML}$: $5 vs $10 (\\$0) $$x^2$$');
    expect(html).toContain('On &lt;BSML&gt; &amp; ');
    expect(html).toContain('class="katex"');
    expect(html).toContain('class="katex-display"');
    expect(html).toContain('$5 vs $10 ($0)');
  });
});
