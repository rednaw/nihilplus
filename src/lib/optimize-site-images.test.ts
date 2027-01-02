import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { afterEach, describe, expect, it } from 'vitest';
import { optimizeSiteImages, resolveOptimizeLimits } from './optimize-site-images.ts';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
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
  it('converts build images, strips metadata, and leaves the favicon', async () => {
    const siteDir = await mkdtemp(path.join(tmpdir(), 'nihilplus-images-'));
    tempDirs.push(siteDir);
    const images = path.join(siteDir, 'assets', 'images');
    await mkdir(images, { recursive: true });

    const jpeg = await sharp({
      create: { width: 2000, height: 1000, channels: 3, background: '#336699' }
    })
      .jpeg()
      .withMetadata({ orientation: 6 })
      .toBuffer();

    await writeFile(path.join(images, 'portrait.jpg'), jpeg);
    await writeFile(path.join(images, 'favicon.png'), jpeg);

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
    await expect(readFile(path.join(images, 'favicon.png'))).resolves.toBeTruthy();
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
});
