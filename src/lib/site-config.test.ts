import { describe, expect, it } from 'vitest';
import { canonicalUrl, stripSiteBase } from './site-config.ts';

describe('canonicalUrl', () => {
  it('builds an absolute GitHub Pages URL', () => {
    expect(canonicalUrl('/')).toBe('https://rednaw.github.io/nihilplus/');
    expect(canonicalUrl('/news/')).toBe('https://rednaw.github.io/nihilplus/news/');
  });
});

describe('stripSiteBase', () => {
  it('removes the project prefix', () => {
    expect(stripSiteBase('/nihilplus/')).toBe('/');
    expect(stripSiteBase('/nihilplus/people/')).toBe('/people/');
    expect(stripSiteBase('/people/')).toBe('/people/');
  });
});
