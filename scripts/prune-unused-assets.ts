#!/usr/bin/env node
/**
 * Drop unused portraits and logos from the built site.
 *
 * Source files under static/assets/{people,logos} stay in git. Only build
 * output is changed. `vite preview` reads `.svelte-kit/output/client`, so that
 * tree is pruned the same way when the target is `build`.
 *
 * Usage:
 *   node --experimental-strip-types scripts/prune-unused-assets.ts [build]
 */

import { existsSync } from 'node:fs';
import { pruneUnusedPortraitsAndLogos } from '../src/lib/prune-unused-assets.ts';

const siteDir = process.argv[2] ?? 'build';
const contentDir = 'src/content';

try {
  const result = await pruneUnusedPortraitsAndLogos({ siteDir, contentDir });
  console.log(
    `prune-unused-assets: kept=${result.kept.length} removed=${result.removed.length}`
  );

  const previewClient = '.svelte-kit/output/client';
  if (siteDir === 'build' && existsSync(`${previewClient}/assets`)) {
    const preview = await pruneUnusedPortraitsAndLogos({
      siteDir: previewClient,
      contentDir
    });
    console.log(
      `prune-unused-assets: preview kept=${preview.kept.length} removed=${preview.removed.length}`
    );
  }
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`error: ${message}`);
  process.exit(1);
}
