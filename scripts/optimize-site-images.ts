#!/usr/bin/env node
/**
 * Optimize built site images for deploy: resize, WebP, rewrite references.
 *
 * Source files under static/ keep the names authors uploaded. Only build
 * output is changed. `vite preview` reads `.svelte-kit/output`, so that tree
 * reuses the WebP files from `build/` and is rewritten without a second Sharp pass.
 *
 * Usage:
 *   node --experimental-strip-types scripts/optimize-site-images.ts [build]
 *
 * Env:
 *   MAX_EDGE  max long edge in pixels (default 1600)
 *   QUALITY   WebP quality 1–100 (default 80)
 */

import { existsSync } from 'node:fs';
import {
  mirrorOptimizedImages,
  optimizeSiteImages,
  rewriteAndRehashSite,
  rewriteBuiltReferences
} from '../src/lib/optimize-site-images.ts';

const siteDir = process.argv[2] ?? 'build';

try {
  const result = await optimizeSiteImages({ siteDir });
  console.log(
    `optimize-site-images: converted=${result.converted} rewritten=${result.rewrittenFiles} replacements=${result.replacements} rehashed=${result.rehashedFiles}`
  );
  console.log(
    `optimize-site-images: image payload ${(result.bytesBefore / 1048576).toFixed(2)} MiB -> ${(result.bytesAfter / 1048576).toFixed(2)} MiB`
  );

  const previewClient = '.svelte-kit/output/client';
  const previewPages = '.svelte-kit/output/prerendered';
  if (siteDir === 'build' && existsSync(`${previewClient}/assets`)) {
    await mirrorOptimizedImages(siteDir, previewClient, result.conversions);
    const preview = await rewriteAndRehashSite(previewClient, result.conversions);
    const pages = await rewriteBuiltReferences(previewPages, result.conversions, preview.renames);
    console.log(
      `optimize-site-images: preview client converted=${result.converted} prerendered rewritten=${pages}`
    );
  }
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`error: ${message}`);
  process.exit(1);
}
