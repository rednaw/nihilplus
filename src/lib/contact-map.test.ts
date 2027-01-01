import { describe, expect, it } from 'vitest';
import { ILLC_MAP } from './contact-map.ts';

describe('ILLC_MAP', () => {
  it('keeps the Science Park pin and zoom bounds', () => {
    expect(ILLC_MAP.image).toBe('assets/site/illc-map.jpg');
    expect(ILLC_MAP.zoom).toBe(13);
    expect(ILLC_MAP.minZoom).toBeLessThan(ILLC_MAP.zoom);
    expect(ILLC_MAP.tileMaxZoom).toBeGreaterThan(ILLC_MAP.maxZoom);
  });
});
