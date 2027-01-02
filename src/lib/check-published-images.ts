/**
 * After a production build, published pages must point at WebP files that exist.
 * Convertible JPEG/PNG links, other than the favicon, are a coverage miss.
 */

import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { isConvertibleRaster } from './published-images.ts';

const SCAN_SUFFIXES = new Set(['.html', '.js', '.css', '.json', '.xml', '.svg']);
const IMAGE_EXT_RE = /\.(?:jpe?g|png|webp)$/i;
/** Slash-prefixed published URLs anywhere in a scanned file. */
const ROOTED_ASSET_REF_RE =
  /(?:https?:\/\/[^"' )\s]+)?(\/(?:[A-Za-z0-9._-]+\/)*assets\/[A-Za-z0-9._/-]+\.(?:jpe?g|png|webp))/gi;
const ATTR_REF_RE = /\b(?:src|href|srcset|content)=["']([^"']+)["']/gi;
const CSS_URL_REF_RE = /url\(\s*(['"]?)([^'")]+)\1\s*\)/gi;

export interface PublishedImageIssue {
  file: string;
  message: string;
}

export interface PublishedImageScanOptions {
  extraScanDirs?: string[];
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

function stripUrlSuffix(value: string): string {
  const index = value.search(/[?#]/);
  return index === -1 ? value : value.slice(0, index);
}

function assetRelFromRef(ref: string): string | undefined {
  const posix = stripUrlSuffix(ref.replaceAll('\\', '/').trim());
  const index = posix.lastIndexOf('assets/');
  if (index === -1) return undefined;
  const assetRel = posix.slice(index);
  if (!IMAGE_EXT_RE.test(assetRel)) return undefined;
  return assetRel;
}

function addRef(refs: Set<string>, value: string | undefined) {
  if (!value) return;
  const assetRel = assetRelFromRef(value);
  if (assetRel) refs.add(assetRel);
}

/** Collect published image paths from rooted URLs, attributes, srcset, and CSS url(). */
export function collectPublishedAssetRefs(text: string): string[] {
  const refs = new Set<string>();
  for (const match of text.matchAll(ROOTED_ASSET_REF_RE)) {
    addRef(refs, match[1]);
  }
  for (const match of text.matchAll(ATTR_REF_RE)) {
    for (const part of (match[1] ?? '').split(',')) {
      addRef(refs, part.trim().split(/\s+/)[0]);
    }
  }
  for (const match of text.matchAll(CSS_URL_REF_RE)) {
    addRef(refs, match[2]);
  }
  return [...refs];
}

async function scanDir(
  scanRoot: string,
  assetRoot: string,
  issues: PublishedImageIssue[],
  seenMissing: Set<string>
): Promise<void> {
  const rootStat = await stat(scanRoot).catch(() => null);
  if (!rootStat?.isDirectory()) {
    throw new Error(`site directory not found: ${scanRoot}`);
  }

  for (const file of await walk(scanRoot)) {
    if (!SCAN_SUFFIXES.has(path.extname(file).toLowerCase())) continue;
    const relFile = toPosix(path.relative(scanRoot, file));
    if (relFile === 'admin' || relFile.startsWith('admin/')) continue;
    const text = await readFile(file, 'utf8');
    for (const assetRel of collectPublishedAssetRefs(text)) {
      if (isConvertibleRaster(assetRel)) {
        issues.push({
          file: relFile,
          message: `convertible raster still referenced: ${assetRel}`
        });
        continue;
      }
      if (!assetRel.toLowerCase().endsWith('.webp')) continue;
      const assetPath = path.join(assetRoot, assetRel);
      const exists = await stat(assetPath).then((info) => info.isFile()).catch(() => false);
      if (exists || seenMissing.has(assetRel)) continue;
      seenMissing.add(assetRel);
      issues.push({
        file: relFile,
        message: `referenced WebP is missing: ${assetRel}`
      });
    }
  }
}

/** Collect coverage problems in a built site directory. */
export async function findPublishedImageIssues(
  siteDir: string,
  options: PublishedImageScanOptions = {}
): Promise<PublishedImageIssue[]> {
  const root = path.resolve(siteDir);
  const issues: PublishedImageIssue[] = [];
  const seenMissing = new Set<string>();
  await scanDir(root, root, issues, seenMissing);
  for (const extra of options.extraScanDirs ?? []) {
    await scanDir(path.resolve(extra), root, issues, seenMissing);
  }
  return issues;
}

/** Throw when `siteDir` still publishes a convertible raster or a missing WebP. */
export async function assertPublishedImages(
  siteDir: string,
  options: PublishedImageScanOptions = {}
): Promise<void> {
  const issues = await findPublishedImageIssues(siteDir, options);
  if (issues.length === 0) return;
  const details = issues.map((issue) => `- ${issue.file}: ${issue.message}`).join('\n');
  throw new Error(`published image coverage failed:\n${details}`);
}
