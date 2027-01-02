import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  assertPublishedImages,
  collectPublishedAssetRefs,
  findPublishedImageIssues
} from './check-published-images.ts';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

async function siteWith(files: Record<string, string>): Promise<string> {
  const siteDir = await mkdtemp(path.join(tmpdir(), 'nihilplus-coverage-'));
  tempDirs.push(siteDir);
  for (const [rel, contents] of Object.entries(files)) {
    const full = path.join(siteDir, rel);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, contents);
  }
  return siteDir;
}

describe('collectPublishedAssetRefs', () => {
  it('reads rooted URLs, srcset, CSS url(), and relative assets', () => {
    expect(
      collectPublishedAssetRefs(
        '<img src="/nihilplus/assets/site/landing.webp" srcset="assets/site/landing.webp 1x, /nihilplus/assets/people/ada.webp 2x">'
      ).sort()
    ).toEqual(['assets/people/ada.webp', 'assets/site/landing.webp']);
    expect(collectPublishedAssetRefs('background:url(../assets/logos/uva.png)')).toEqual([
      'assets/logos/uva.png'
    ]);
    expect(collectPublishedAssetRefs('assetPath("assets/site/landing.jpg")')).toEqual([]);
  });
});

describe('findPublishedImageIssues', () => {
  it('accepts WebP links, favicon PNG, and existing files', async () => {
    const siteDir = await siteWith({
      'index.html':
        '<img src="/nihilplus/assets/site/landing.webp"><link href="/nihilplus/assets/site/favicon.png">',
      'assets/site/landing.webp': 'webp',
      'assets/site/favicon.png': 'png'
    });
    expect(await findPublishedImageIssues(siteDir)).toEqual([]);
    await expect(assertPublishedImages(siteDir)).resolves.toBeUndefined();
  });

  it('fails when a convertible raster is still referenced or a WebP is missing', async () => {
    const leftover = await siteWith({
      'index.html': '<img src="/nihilplus/assets/site/landing.jpg">',
      'assets/site/landing.jpg': 'jpg'
    });
    await expect(assertPublishedImages(leftover)).rejects.toThrow(/convertible raster/);

    const missing = await siteWith({
      'index.html': '<img src="/nihilplus/assets/people/ada.webp">'
    });
    await expect(assertPublishedImages(missing)).rejects.toThrow(/referenced WebP is missing/);
  });

  it('fails on relative, srcset, and CSS convertible rasters', async () => {
    const relative = await siteWith({
      'index.html': '<img src="assets/site/landing.jpg">',
      'assets/site/landing.jpg': 'jpg'
    });
    await expect(assertPublishedImages(relative)).rejects.toThrow(/convertible raster/);

    const srcset = await siteWith({
      'index.html': '<img srcset="/nihilplus/assets/site/landing.jpg 1x">',
      'assets/site/landing.jpg': 'jpg'
    });
    await expect(assertPublishedImages(srcset)).rejects.toThrow(/convertible raster/);

    const css = await siteWith({
      'app.css': 'body{background:url(../assets/site/landing.png)}',
      'assets/site/landing.png': 'png'
    });
    await expect(assertPublishedImages(css)).rejects.toThrow(/convertible raster/);
  });

  it('scans extra preview HTML against the client asset tree', async () => {
    const clientDir = await siteWith({
      'assets/site/landing.webp': 'webp'
    });
    const prerendered = await siteWith({
      'pages/index.html': '<img src="/nihilplus/assets/site/landing.webp">'
    });
    expect(
      await findPublishedImageIssues(clientDir, { extraScanDirs: [prerendered] })
    ).toEqual([]);

    const leftoverHtml = await siteWith({
      'pages/index.html': '<img src="assets/site/landing.jpg">'
    });
    await expect(
      assertPublishedImages(clientDir, { extraScanDirs: [leftoverHtml] })
    ).rejects.toThrow(/convertible raster/);
  });

  it('ignores admin bundles and unpublished source path strings', async () => {
    const siteDir = await siteWith({
      'index.html': '<img src="/nihilplus/assets/site/landing.webp">',
      'assets/site/landing.webp': 'webp',
      '_app/immutable/nodes/home.js': 'assetPath("assets/site/landing.jpg")',
      'admin/cms/terra-draw.js':
        'https://raw.githubusercontent.com/JamesLMilner/terra-draw/refs/heads/main/assets/markers/marker-blue.png'
    });
    expect(await findPublishedImageIssues(siteDir)).toEqual([]);
  });
});
