/**
 * Optimize a built static site: downscale raster images, write WebP, strip
 * metadata, rewrite references, then drop the original files from the output.
 *
 * Source files under `static/` stay as the author uploaded them. Only `build/`
 * changes. Favicons are left alone so the existing PNG icon link stays valid.
 */

import { createHash } from 'node:crypto';
import { copyFile, mkdir, readdir, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const SOURCE_SUFFIXES = new Set(['.jpg', '.jpeg', '.png']);
const REWRITE_SUFFIXES = new Set(['.html', '.js', '.css', '.json', '.xml', '.svg']);
const SKIP_BASENAMES = new Set(['favicon.jpg', 'favicon.jpeg', 'favicon.png', 'favicon-dark.png']);
const TOKEN_EDGE = '[A-Za-z0-9._-]';
const PATH_EDGE = '[A-Za-z0-9._-]';

export interface OptimizeOptions {
  siteDir: string;
  maxEdge?: number;
  quality?: number;
}

export interface OptimizeResult {
  converted: number;
  bytesBefore: number;
  bytesAfter: number;
  rewrittenFiles: number;
  replacements: number;
  rehashedFiles: number;
  conversions: Conversion[];
  renames: Array<{ fromName: string; toName: string }>;
}

export interface Conversion {
  fromRel: string;
  toRel: string;
}

export interface FileRename {
  fromName: string;
  toName: string;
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
  const base = path.basename(file).toLowerCase();
  if (SKIP_BASENAMES.has(base)) return false;
  return SOURCE_SUFFIXES.has(path.extname(file).toLowerCase());
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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

function replaceToken(text: string, fromName: string, toName: string): string {
  const pattern = new RegExp(`(?<!${TOKEN_EDGE})${escapeRegExp(fromName)}(?!${TOKEN_EDGE})`, 'g');
  return text.replace(pattern, toName);
}

/** Replace `assets/.../name.jpg` with the matching `.webp` path. Leaves favicons. */
export function rewriteImageReferences(
  text: string,
  conversions: Conversion[]
): { text: string; count: number } {
  let count = 0;
  let next = text;
  const ordered = [...conversions].sort((a, b) => b.fromRel.length - a.fromRel.length);
  for (const { fromRel, toRel } of ordered) {
    const pattern = new RegExp(
      `(?<!${PATH_EDGE})${escapeRegExp(fromRel)}(?!${PATH_EDGE})`,
      'g'
    );
    next = next.replace(pattern, () => {
      count += 1;
      return toRel;
    });
  }
  return { text: next, count };
}

function shortHash(contents: Buffer): string {
  return createHash('sha256').update(contents).digest('base64url').slice(0, 8);
}

function rehashedName(fileName: string, hash: string): string {
  const ext = path.extname(fileName);
  const stem = fileName.slice(0, -ext.length);
  const dot = stem.lastIndexOf('.');
  if (dot === -1) return `${stem}.${hash}${ext}`;
  return `${stem.slice(0, dot)}.${hash}${ext}`;
}

async function rehashImmutable(siteDir: string, changed: Set<string>): Promise<FileRename[]> {
  const immutableRoot = path.join(siteDir, '_app', 'immutable');
  const applied: FileRename[] = [];
  const pending = new Set(changed);
  const immutableStat = await stat(immutableRoot).catch(() => null);
  const maxRounds = immutableStat?.isDirectory() ? (await walk(immutableRoot)).length * 2 + 8 : 1;
  let rounds = 0;

  while (pending.size > 0) {
    if (++rounds > maxRounds) {
      throw new Error('circular chunk references while rehashing immutable files');
    }
    const renames: Array<{ from: string; to: string; fromName: string; toName: string }> = [];
    for (const file of pending) {
      if (!file.startsWith(immutableRoot + path.sep)) continue;
      const contents = await readFile(file);
      const fromName = path.basename(file);
      const toName = rehashedName(fromName, shortHash(contents));
      if (toName === fromName) continue;
      renames.push({
        from: file,
        to: path.join(path.dirname(file), toName),
        fromName,
        toName
      });
    }
    pending.clear();
    if (renames.length === 0) break;

    for (const item of renames) {
      await rename(item.from, item.to);
      applied.push({ fromName: item.fromName, toName: item.toName });
    }

    const files = await walk(siteDir);
    for (const file of files) {
      if (!REWRITE_SUFFIXES.has(path.extname(file).toLowerCase())) continue;
      const before = await readFile(file, 'utf8');
      let after = before;
      for (const item of renames) {
        after = replaceToken(after, item.fromName, item.toName);
      }
      if (after !== before) {
        await writeFile(file, after);
        if (file.startsWith(immutableRoot + path.sep)) pending.add(file);
      }
    }
  }

  return applied;
}

async function rewriteConversions(siteDir: string, conversions: Conversion[]): Promise<{
  rewrittenFiles: number;
  replacements: number;
  changedImmutable: Set<string>;
}> {
  let rewrittenFiles = 0;
  let replacements = 0;
  const changedImmutable = new Set<string>();
  const immutableRoot = path.join(siteDir, '_app', 'immutable');
  if (conversions.length === 0) {
    return { rewrittenFiles, replacements, changedImmutable };
  }
  for (const file of await walk(siteDir)) {
    if (!REWRITE_SUFFIXES.has(path.extname(file).toLowerCase())) continue;
    const before = await readFile(file, 'utf8');
    const rewritten = rewriteImageReferences(before, conversions);
    if (rewritten.count === 0) continue;
    await writeFile(file, rewritten.text);
    rewrittenFiles += 1;
    replacements += rewritten.count;
    if (file.startsWith(immutableRoot + path.sep)) changedImmutable.add(file);
  }
  return { rewrittenFiles, replacements, changedImmutable };
}

/** Apply image-path and hashed-filename rewrites under a directory that has no image files of its own. */
export async function rewriteBuiltReferences(
  root: string,
  conversions: Conversion[],
  renames: FileRename[]
): Promise<number> {
  const dir = path.resolve(root);
  const dirStat = await stat(dir).catch(() => null);
  if (!dirStat?.isDirectory()) return 0;

  let rewrittenFiles = 0;
  for (const file of await walk(dir)) {
    if (!REWRITE_SUFFIXES.has(path.extname(file).toLowerCase())) continue;
    const before = await readFile(file, 'utf8');
    let after = rewriteImageReferences(before, conversions).text;
    for (const item of renames) {
      after = replaceToken(after, item.fromName, item.toName);
    }
    if (after === before) continue;
    await writeFile(file, after);
    rewrittenFiles += 1;
  }
  return rewrittenFiles;
}

/** Copy already-optimized WebP files into another tree and drop the source rasters. */
export async function mirrorOptimizedImages(
  fromSiteDir: string,
  toSiteDir: string,
  conversions: Conversion[]
): Promise<void> {
  const fromRoot = path.resolve(fromSiteDir);
  const toRoot = path.resolve(toSiteDir);
  for (const { fromRel, toRel } of conversions) {
    const srcWebp = path.join(fromRoot, toRel);
    const destWebp = path.join(toRoot, toRel);
    const destSrc = path.join(toRoot, fromRel);
    await mkdir(path.dirname(destWebp), { recursive: true });
    await copyFile(srcWebp, destWebp);
    await unlink(destSrc).catch(() => undefined);
  }
}

export async function rewriteAndRehashSite(
  siteDir: string,
  conversions: Conversion[]
): Promise<Pick<OptimizeResult, 'rewrittenFiles' | 'replacements' | 'rehashedFiles' | 'renames'>> {
  const dir = path.resolve(siteDir);
  const rewritten = await rewriteConversions(dir, conversions);
  const renames = await rehashImmutable(dir, rewritten.changedImmutable);
  return {
    rewrittenFiles: rewritten.rewrittenFiles,
    replacements: rewritten.replacements,
    rehashedFiles: renames.length,
    renames
  };
}

export async function optimizeSiteImages(options: OptimizeOptions): Promise<OptimizeResult> {
  const siteDir = path.resolve(options.siteDir);
  const { maxEdge, quality } = resolveOptimizeLimits(options);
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
    const before = (await stat(src)).size;
    bytesBefore += before;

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

    const after = (await stat(dest)).size;
    bytesAfter += after;
    await unlink(src);

    conversions.push({
      fromRel: toPosix(path.relative(siteDir, src)),
      toRel: toPosix(path.relative(siteDir, dest))
    });
  }

  const rewritten = await rewriteConversions(siteDir, conversions);
  const renames = await rehashImmutable(siteDir, rewritten.changedImmutable);

  return {
    converted: conversions.length,
    bytesBefore,
    bytesAfter,
    rewrittenFiles: rewritten.rewrittenFiles,
    replacements: rewritten.replacements,
    rehashedFiles: renames.length,
    conversions,
    renames
  };
}
