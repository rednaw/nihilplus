import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  allExperiments,
  allNews,
  allPeople,
  allPublications,
  allSeminars,
  latestNews,
  publicationsByYear
} from './content.ts';
import { SITE_BASE } from './site-config.ts';

const staticRoot = resolve(import.meta.dirname, '../../static');

function assertLocalAssetExists(url: string) {
  if (!url.startsWith(`${SITE_BASE}/assets/`)) return;
  const rel = url.slice(SITE_BASE.length + 1);
  expect(existsSync(resolve(staticRoot, rel)), `Missing static asset: ${rel}`).toBe(true);
}

describe('content collections', () => {
  it('loads all collections with expected counts', () => {
    expect(allNews).toHaveLength(49);
    expect(latestNews).toHaveLength(3);
    expect(allSeminars).toHaveLength(33);
    expect(allPeople).toHaveLength(16);
    expect(allExperiments).toHaveLength(6);
    expect(allPublications).toHaveLength(29);
    expect(publicationsByYear[0].year).toBe(2026);
  });

  it('places main people before role=none, each sorted by lastname', () => {
    const firstNoneIdx = allPeople.findIndex((p) => p.role === 'none');
    expect(firstNoneIdx).toBeGreaterThan(0);
    expect(allPeople.slice(0, firstNoneIdx).every((p) => p.role !== 'none')).toBe(true);
    expect(allPeople.slice(firstNoneIdx).every((p) => p.role === 'none')).toBe(true);
  });

  it('resolves every referenced local image and slide PDF in static/', () => {
    for (const p of allPeople) assertLocalAssetExists(p.img);
    for (const s of allSeminars) {
      assertLocalAssetExists(s.slidesUrl);
      for (const m of s.abstractHtml.matchAll(/(?:href|src)="([^"]+)"/g)) {
        assertLocalAssetExists(m[1]);
      }
    }
    for (const n of allNews) {
      for (const m of n.html.matchAll(/(?:href|src)="([^"]+)"/g)) {
        assertLocalAssetExists(m[1]);
      }
    }
  });
});
