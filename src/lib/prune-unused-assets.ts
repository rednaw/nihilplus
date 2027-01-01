/**
 * Drop unused portraits and logos from a built site. Source files under
 * `static/assets/people` and `static/assets/logos` stay in git for later CMS use.
 */

import { readdir, readFile, stat, unlink } from 'node:fs/promises';
import path from 'node:path';

const PRUNE_FOLDERS = ['people', 'logos'] as const;
const KEEP_BASENAMES = new Set(['.gitkeep']);
const CONTENT_SUFFIXES = new Set(['.md', '.bib', '.yml', '.yaml', '.html']);
const ASSET_REF_RE = /(?:^|[^A-Za-z0-9._-])(?:\.?\/)?assets\/(people|logos)\/([A-Za-z0-9._-]+)/g;

export type PruneFolder = (typeof PRUNE_FOLDERS)[number];

export interface PruneUnusedAssetsOptions {
  siteDir: string;
  contentDir: string;
}

export interface PruneUnusedAssetsResult {
  kept: string[];
  removed: string[];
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

function stemOf(fileName: string): string {
  const ext = path.extname(fileName);
  return ext ? fileName.slice(0, -ext.length) : fileName;
}

/** Collect `people/<stem>` and `logos/<stem>` keys referenced by content files. */
export async function collectReferencedPortraitAndLogoStems(
  contentDir: string
): Promise<Set<string>> {
  const root = path.resolve(contentDir);
  const rootStat = await stat(root).catch(() => null);
  if (!rootStat?.isDirectory()) {
    throw new Error(`content directory not found: ${root}`);
  }

  const referenced = new Set<string>();
  for (const file of await walk(root)) {
    if (!CONTENT_SUFFIXES.has(path.extname(file).toLowerCase())) continue;
    const text = await readFile(file, 'utf8');
    for (const match of text.matchAll(ASSET_REF_RE)) {
      const folder = match[1] as PruneFolder;
      const fileName = match[2];
      referenced.add(`${folder}/${stemOf(fileName)}`);
    }
  }
  return referenced;
}

/** Delete unreferenced files under `assets/people` and `assets/logos` in `siteDir`. */
export async function pruneUnusedPortraitsAndLogos(
  options: PruneUnusedAssetsOptions
): Promise<PruneUnusedAssetsResult> {
  const siteDir = path.resolve(options.siteDir);
  const siteStat = await stat(siteDir).catch(() => null);
  if (!siteStat?.isDirectory()) {
    throw new Error(`site directory not found: ${siteDir}`);
  }

  const referenced = await collectReferencedPortraitAndLogoStems(options.contentDir);
  const kept: string[] = [];
  const removed: string[] = [];

  for (const folder of PRUNE_FOLDERS) {
    const dir = path.join(siteDir, 'assets', folder);
    const dirStat = await stat(dir).catch(() => null);
    if (!dirStat?.isDirectory()) continue;

    for (const file of await walk(dir)) {
      const base = path.basename(file);
      const rel = toPosix(path.relative(siteDir, file));
      if (KEEP_BASENAMES.has(base) || referenced.has(`${folder}/${stemOf(base)}`)) {
        kept.push(rel);
        continue;
      }
      await unlink(file);
      removed.push(rel);
    }
  }

  kept.sort();
  removed.sort();
  return { kept, removed };
}
