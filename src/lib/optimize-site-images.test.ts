import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { afterEach, describe, expect, it } from 'vitest';
import { optimizeSiteImages, rewriteImageReferences } from './optimize-site-images.ts';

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
});
