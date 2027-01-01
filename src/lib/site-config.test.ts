import { describe, expect, it } from 'vitest';
import { absoluteAssetUrl, canonicalUrl, LANDING_IMAGE, stripSiteBase } from './site-config.ts';

describe('canonicalUrl', () => {
  it('builds an absolute GitHub Pages URL', () => {
    expect(canonicalUrl('/')).toBe('https://rednaw.github.io/nihilplus/');
    expect(canonicalUrl('/news/')).toBe('https://rednaw.github.io/nihilplus/news/');
  });
});

describe('absoluteAssetUrl', () => {
  it('builds an absolute landing-image URL from origin and base', () => {
    expect(absoluteAssetUrl(LANDING_IMAGE)).toBe(
      'https://rednaw.github.io/nihilplus/assets/site/landing.jpg'
    );
    expect(absoluteAssetUrl(LANDING_IMAGE, 'https://nihilplus.example', '')).toBe(
      'https://nihilplus.example/assets/site/landing.jpg'
    );
  });
});

describe('stripSiteBase', () => {
  it('removes the project prefix', () => {
    expect(stripSiteBase('/nihilplus/')).toBe('/');
    expect(stripSiteBase('/nihilplus/people/')).toBe('/people/');
    expect(stripSiteBase('/people/')).toBe('/people/');
  });
});
