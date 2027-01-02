#!/usr/bin/env node
/**
 * Convert built site images to WebP, then fail if published links still point
 * at a convertible JPEG/PNG or at a missing WebP file.
 *
 * Source files under static/ keep the names authors uploaded. Published HTML
 * already uses `.webp` paths. `vite preview` reads `.svelte-kit/output/client`,
 * so that tree is converted the same way when the target is `build`.
 *
 * Usage:
 *   node --experimental-strip-types scripts/optimize-site-images.ts [build]
 *
 * Env:
 *   MAX_EDGE  max long edge in pixels (default 1600)
 *   QUALITY   WebP quality 1–100 (default 80)
 */

import { existsSync } from 'node:fs';
import { assertPublishedImages } from '../src/lib/check-published-images.ts';
import { optimizeSiteImages } from '../src/lib/optimize-site-images.ts';

const siteDir = process.argv[2] ?? 'build';

try {
  const result = await optimizeSiteImages({ siteDir });
  console.log(`optimize-site-images: converted=${result.converted}`);
  console.log(
    `optimize-site-images: image payload ${(result.bytesBefore / 1048576).toFixed(2)} MiB -> ${(result.bytesAfter / 1048576).toFixed(2)} MiB`
  );

  const previewClient = '.svelte-kit/output/client';
  const previewPages = '.svelte-kit/output/prerendered';
  if (siteDir === 'build' && existsSync(`${previewClient}/assets`)) {
    const preview = await optimizeSiteImages({ siteDir: previewClient });
    console.log(`optimize-site-images: preview converted=${preview.converted}`);
    await assertPublishedImages(previewClient, {
      extraScanDirs: existsSync(previewPages) ? [previewPages] : []
    });
  }

  await assertPublishedImages(siteDir);
  console.log('optimize-site-images: published image coverage ok');
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`error: ${message}`);
  process.exit(1);
}
