import { describe, expect, it } from 'vitest';
import {
  isConvertibleRaster,
  publishedRasterRel,
  sourceRasterCandidates
} from './published-images.ts';

describe('publishedRasterRel', () => {
  it('rewrites convertible rasters and leaves the favicon and other files', () => {
    expect(publishedRasterRel('assets/site/landing.jpg')).toBe('assets/site/landing.webp');
    expect(publishedRasterRel('assets/people/nbezhanishvili.jpeg')).toBe(
      'assets/people/nbezhanishvili.webp'
    );
    expect(publishedRasterRel('assets/logos/uva.png')).toBe('assets/logos/uva.webp');
    expect(publishedRasterRel('assets/site/favicon.png')).toBe('assets/site/favicon.png');
    expect(publishedRasterRel('assets/slides/talk.pdf')).toBe('assets/slides/talk.pdf');
    expect(isConvertibleRaster('assets/site/favicon.png')).toBe(false);
    expect(sourceRasterCandidates('assets/site/landing.webp')).toEqual([
      'assets/site/landing.jpg',
      'assets/site/landing.jpeg',
      'assets/site/landing.png',
      'assets/site/landing.webp'
    ]);
  });
});
