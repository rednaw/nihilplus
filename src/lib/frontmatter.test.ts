import { describe, expect, it } from 'vitest';
import { parseFrontmatter } from './frontmatter.ts';

describe('parseFrontmatter', () => {
  it('parses YAML frontmatter and Markdown body', () => {
    const doc = parseFrontmatter(
      [
        '---',
        "date: '2026-04-10'",
        'url: https://example.org',
        '---',
        '',
        '### Heading',
        '',
        'Body with: colons and **Markdown**.'
      ].join('\n'),
      'news/sample.md'
    );

    expect(doc).toEqual({
      data: { date: '2026-04-10', url: 'https://example.org' },
      body: '### Heading\n\nBody with: colons and **Markdown**.'
    });
  });

  it('handles empty frontmatter, empty body, and files without frontmatter', () => {
    expect(parseFrontmatter('---\n---\n\nJust body')).toEqual({
      data: {},
      body: 'Just body'
    });
    expect(parseFrontmatter('---\nname: Maria\n---\n')).toEqual({
      data: { name: 'Maria' },
      body: ''
    });
    expect(parseFrontmatter('Plain markdown only')).toEqual({
      data: {},
      body: 'Plain markdown only'
    });
  });

  it('throws actionable errors for unclosed or invalid frontmatter', () => {
    expect(() => parseFrontmatter('---\ndate: 2026-01-01\nno closing', 'bad.md')).toThrow(
      'bad.md: unclosed frontmatter delimiter "---"'
    );
    expect(() => parseFrontmatter('---\ntitle: [unclosed\n---\n', 'broken.md')).toThrow(
      /broken\.md: invalid frontmatter YAML/
    );
    expect(() => parseFrontmatter('---\n- just\n- a list\n---\n', 'list.md')).toThrow(
      'list.md: frontmatter must be a key-value mapping'
    );
  });
});
