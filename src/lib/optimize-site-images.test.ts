import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { afterEach, describe, expect, it } from 'vitest';
import {
  optimizeSiteImages,
  resolveOptimizeLimits,
  rewriteImageReferences
} from './optimize-site-images.ts';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe('rewriteImageReferences', () => {
  it('rewrites jpg and png asset paths and leaves the favicon', () => {
    const input =
      '<img src="/nihilplus/assets/images/portrait.jpg"><link href="/nihilplus/assets/images/favicon.jpg">';
    const { text, count } = rewriteImageReferences(input, [
      { fromRel: 'assets/images/portrait.jpg', toRel: 'assets/images/portrait.webp' }
    ]);
    expect(count).toBe(1);
    expect(text).toContain('assets/images/portrait.webp');
    expect(text).toContain('assets/images/favicon.jpg');
  });

  it('rewrites only bounded asset paths', () => {
    const { text, count } = rewriteImageReferences(
      'assets/images/portrait.jpg assets/images/portrait.jpg.bak xassets/images/portrait.jpg',
      [{ fromRel: 'assets/images/portrait.jpg', toRel: 'assets/images/portrait.webp' }]
    );
    expect(count).toBe(1);
    expect(text).toBe(
      'assets/images/portrait.webp assets/images/portrait.jpg.bak xassets/images/portrait.jpg'
    );
  });
});

describe('resolveOptimizeLimits', () => {
  it('rejects non-finite or out-of-range MAX_EDGE and QUALITY values', () => {
    expect(() => resolveOptimizeLimits({ maxEdge: Number.NaN })).toThrow(/MAX_EDGE/);
    expect(() => resolveOptimizeLimits({ maxEdge: 0 })).toThrow(/MAX_EDGE/);
    expect(() => resolveOptimizeLimits({ quality: 0 })).toThrow(/QUALITY/);
    expect(() => resolveOptimizeLimits({ quality: 101 })).toThrow(/QUALITY/);
    expect(resolveOptimizeLimits({ maxEdge: 800, quality: 70 })).toEqual({
      maxEdge: 800,
      quality: 70
    });
  });
});

describe('optimizeSiteImages', () => {
  it('converts build images, strips metadata, and rewrites html and hashed js', async () => {
    const siteDir = await mkdtemp(path.join(tmpdir(), 'nihilplus-images-'));
    tempDirs.push(siteDir);
    const images = path.join(siteDir, 'assets', 'images');
    const chunkDir = path.join(siteDir, '_app', 'immutable', 'chunks');
    await mkdir(images, { recursive: true });
    await mkdir(chunkDir, { recursive: true });

    const jpeg = await sharp({
      create: { width: 2000, height: 1000, channels: 3, background: '#336699' }
    })
      .jpeg()
      .withMetadata({ orientation: 6 })
      .toBuffer();

    await writeFile(path.join(images, 'portrait.jpg'), jpeg);
    await writeFile(path.join(images, 'favicon.jpg'), jpeg);
    await writeFile(
      path.join(siteDir, 'index.html'),
      '<img src="/site/assets/images/portrait.jpg"><link href="/site/assets/images/favicon.jpg"><script src="/site/_app/immutable/chunks/abc12345.js"></script>'
    );
    await writeFile(
      path.join(chunkDir, 'abc12345.js'),
      'export const img = "assets/images/portrait.jpg";'
    );

    const result = await optimizeSiteImages({ siteDir, maxEdge: 1600, quality: 80 });
    expect(result.converted).toBe(1);

    const webp = path.join(images, 'portrait.webp');
    const meta = await sharp(webp).metadata();
    expect(meta.format).toBe('webp');
    expect(meta.width).toBe(800);
    expect(meta.height).toBe(1600);
    expect(meta.exif).toBeUndefined();
    expect(meta.orientation).toBeUndefined();

    await expect(readFile(path.join(images, 'portrait.jpg'))).rejects.toThrow();
    await expect(readFile(path.join(images, 'favicon.jpg'))).resolves.toBeTruthy();

    const html = await readFile(path.join(siteDir, 'index.html'), 'utf8');
    expect(html).toContain('assets/images/portrait.webp');
    expect(html).toContain('assets/images/favicon.jpg');
    expect(html).not.toContain('abc12345.js');

    const chunks = await readFile(
      path.join(chunkDir, html.match(/chunks\/([^"]+\.js)/)?.[1] ?? ''),
      'utf8'
    );
    expect(chunks).toContain('assets/images/portrait.webp');
    expect(result.bytesAfter).toBeLessThan(result.bytesBefore);
  });

  it('rejects stem collisions between jpg and png sources', async () => {
    const siteDir = await mkdtemp(path.join(tmpdir(), 'nihilplus-images-'));
    tempDirs.push(siteDir);
    const images = path.join(siteDir, 'assets', 'images');
    await mkdir(images, { recursive: true });
    const raster = await sharp({
      create: { width: 8, height: 8, channels: 3, background: '#112233' }
    })
      .jpeg()
      .toBuffer();
    await writeFile(path.join(images, 'foo.jpg'), raster);
    await writeFile(path.join(images, 'foo.png'), raster);
    await expect(optimizeSiteImages({ siteDir })).rejects.toThrow(/stem collision/);
  });

  it('rewrites hashed chunk names without touching longer basename matches', async () => {
    const siteDir = await mkdtemp(path.join(tmpdir(), 'nihilplus-images-'));
    tempDirs.push(siteDir);
    const images = path.join(siteDir, 'assets', 'images');
    const chunkDir = path.join(siteDir, '_app', 'immutable', 'chunks');
    await mkdir(images, { recursive: true });
    await mkdir(chunkDir, { recursive: true });
    const jpeg = await sharp({
      create: { width: 8, height: 8, channels: 3, background: '#445566' }
    })
      .jpeg()
      .toBuffer();
    await writeFile(path.join(images, 'portrait.jpg'), jpeg);
    await writeFile(
      path.join(siteDir, 'index.html'),
      '<script src="/site/_app/immutable/chunks/foo.js"></script><script src="/site/_app/immutable/chunks/xfoo.js"></script>'
    );
    await writeFile(path.join(chunkDir, 'foo.js'), 'export const img = "assets/images/portrait.jpg";');
    await writeFile(path.join(chunkDir, 'xfoo.js'), 'export const keep = "xfoo.js";');

    await optimizeSiteImages({ siteDir });
    const html = await readFile(path.join(siteDir, 'index.html'), 'utf8');
    expect(html).toContain('xfoo.js');
    expect(html).not.toMatch(/chunks\/foo\.js/);
  });

  it('stops rehashing when chunk references form a cycle', async () => {
    const siteDir = await mkdtemp(path.join(tmpdir(), 'nihilplus-images-'));
    tempDirs.push(siteDir);
    const images = path.join(siteDir, 'assets', 'images');
    const chunkDir = path.join(siteDir, '_app', 'immutable', 'chunks');
    await mkdir(images, { recursive: true });
    await mkdir(chunkDir, { recursive: true });
    const jpeg = await sharp({
      create: { width: 8, height: 8, channels: 3, background: '#778899' }
    })
      .jpeg()
      .toBuffer();
    await writeFile(path.join(images, 'portrait.jpg'), jpeg);
    await writeFile(
      path.join(chunkDir, 'a.js'),
      'export const img = "assets/images/portrait.jpg"; export const other = "b.js";'
    );
    await writeFile(path.join(chunkDir, 'b.js'), 'export const other = "a.js";');

    await expect(optimizeSiteImages({ siteDir })).rejects.toThrow(/circular chunk references/);
  });
});
