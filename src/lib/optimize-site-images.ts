/**
 * Convert a built static site's JPEG and PNG files to WebP. Published links
 * already point at `.webp` before this step. Source files under `static/` stay
 * as the author uploaded them. Favicons are left alone.
 */

import { readdir, stat, unlink } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { isConvertibleRaster } from './published-images.ts';

export interface OptimizeOptions {
  siteDir: string;
  maxEdge?: number;
  quality?: number;
}

export interface OptimizeResult {
  converted: number;
  bytesBefore: number;
  bytesAfter: number;
  conversions: Conversion[];
}

export interface Conversion {
  fromRel: string;
  toRel: string;
}

async function walk(dir: string): Promise<string[]> {
  const out: string[] = [];
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

function toPosix(rel: string): string {
  return rel.split(path.sep).join('/');
}

function shouldConvert(file: string, assetsRoot: string): boolean {
  const rel = toPosix(path.relative(assetsRoot, file));
  if (rel.startsWith('..')) return false;
  return isConvertibleRaster(file);
}

function parseBoundedNumber(
  name: string,
  value: number,
  min: number,
  max?: number
): number {
  if (!Number.isFinite(value) || value < min || (max !== undefined && value > max)) {
    const range = max === undefined ? `>= ${min}` : `${min}–${max}`;
    throw new Error(`${name} must be a finite number ${range} (got ${String(value)})`);
  }
  return value;
}

export function resolveOptimizeLimits(options: { maxEdge?: number; quality?: number } = {}): {
  maxEdge: number;
  quality: number;
} {
  const maxEdge = parseBoundedNumber(
    'MAX_EDGE',
    options.maxEdge ?? Number(process.env.MAX_EDGE ?? 1600),
    1
  );
  const quality = parseBoundedNumber(
    'QUALITY',
    options.quality ?? Number(process.env.QUALITY ?? 80),
    1,
    100
  );
  return { maxEdge, quality };
}

export async function convertRasterFile(
  src: string,
  dest: string,
  options: { maxEdge?: number; quality?: number } = {}
): Promise<{ bytesBefore: number; bytesAfter: number }> {
  const { maxEdge, quality } = resolveOptimizeLimits(options);
  const bytesBefore = (await stat(src)).size;
  await sharp(src)
    .rotate()
    .resize({
      width: maxEdge,
      height: maxEdge,
      fit: 'inside',
      withoutEnlargement: true
    })
    .webp({ quality })
    .toFile(dest);
  return { bytesBefore, bytesAfter: (await stat(dest)).size };
}

export async function convertRasterBuffer(
  src: string,
  options: { maxEdge?: number; quality?: number } = {}
): Promise<Buffer> {
  const { maxEdge, quality } = resolveOptimizeLimits(options);
  return sharp(src)
    .rotate()
    .resize({
      width: maxEdge,
      height: maxEdge,
      fit: 'inside',
      withoutEnlargement: true
    })
    .webp({ quality })
    .toBuffer();
}

/** Convert JPEG/PNG files under `siteDir/assets` to WebP and drop the originals. */
export async function optimizeSiteImages(options: OptimizeOptions): Promise<OptimizeResult> {
  const siteDir = path.resolve(options.siteDir);
  const assetsRoot = path.join(siteDir, 'assets');

  const siteStat = await stat(siteDir).catch(() => null);
  if (!siteStat?.isDirectory()) {
    throw new Error(`site directory not found: ${siteDir}`);
  }
  const assetsStat = await stat(assetsRoot).catch(() => null);
  if (!assetsStat?.isDirectory()) {
    throw new Error(`no images at ${assetsRoot}`);
  }

  const conversions: Conversion[] = [];
  let bytesBefore = 0;
  let bytesAfter = 0;

  const sources = (await walk(assetsRoot))
    .filter((file) => shouldConvert(file, assetsRoot))
    .sort();

  const destOwners = new Map<string, string>();
  for (const src of sources) {
    const dest = src.replace(/\.(jpe?g|png)$/i, '.webp');
    const destRel = toPosix(path.relative(siteDir, dest));
    const existing = destOwners.get(destRel);
    if (existing) {
      throw new Error(
        `image stem collision: ${toPosix(path.relative(siteDir, existing))} and ${toPosix(path.relative(siteDir, src))} both become ${destRel}`
      );
    }
    destOwners.set(destRel, src);
  }

  for (const src of sources) {
    const dest = src.replace(/\.(jpe?g|png)$/i, '.webp');
    const converted = await convertRasterFile(src, dest, options);
    bytesBefore += converted.bytesBefore;
    bytesAfter += converted.bytesAfter;
    await unlink(src);
    conversions.push({
      fromRel: toPosix(path.relative(siteDir, src)),
      toRel: toPosix(path.relative(siteDir, dest))
    });
  }

  return {
    converted: conversions.length,
    bytesBefore,
    bytesAfter,
    conversions
  };
}
