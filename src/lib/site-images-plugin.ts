/**
 * Serve published `.webp` URLs from the original JPEG/PNG files in `static/`
 * during `vite dev` and `vite preview`. The CMS still reads the original names.
 */

import { stat } from 'node:fs/promises';
import path from 'node:path';
import type { Connect, Plugin, PreviewServer, ViteDevServer } from 'vite';
import { convertRasterBuffer } from './optimize-site-images.ts';
import { sourceRasterCandidates } from './published-images.ts';
import { SITE_BASE } from './site-config.ts';

interface CachedWebp {
  mtimeMs: number;
  body: Buffer;
}

function decodePathname(url: string | undefined): string | undefined {
  if (!url) return undefined;
  const raw = url.split('?')[0] ?? '';
  try {
    return decodeURI(raw);
  } catch {
    return undefined;
  }
}

function publishedAssetRel(pathname: string, base: string): string | undefined {
  const prefix = `${base}/`;
  if (!pathname.startsWith(prefix)) return undefined;
  const rel = pathname.slice(prefix.length);
  if (!rel.startsWith('assets/') || !rel.toLowerCase().endsWith('.webp')) return undefined;
  return rel;
}

async function existingFile(file: string): Promise<{ mtimeMs: number } | undefined> {
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) return undefined;
  return { mtimeMs: info.mtimeMs };
}

async function findSourceRaster(root: string, webpRel: string): Promise<string | undefined> {
  const matches: string[] = [];
  for (const candidate of sourceRasterCandidates(webpRel)) {
    if (candidate.toLowerCase().endsWith('.webp')) continue;
    const full = path.join(root, candidate);
    if (await existingFile(full)) matches.push(full);
  }
  if (matches.length > 1) {
    throw new Error(`image stem collision for ${webpRel}: ${matches.join(', ')}`);
  }
  return matches[0];
}

function servePublishedWebp(root: string, base: string): Connect.NextHandleFunction {
  const cache = new Map<string, CachedWebp>();

  return async (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      next();
      return;
    }
    const pathname = decodePathname(req.url);
    const webpRel = pathname ? publishedAssetRel(pathname, base) : undefined;
    if (!webpRel) {
      next();
      return;
    }

    try {
      const published = path.join(root, webpRel);
      if (await existingFile(published)) {
        next();
        return;
      }
      const source = await findSourceRaster(root, webpRel);
      if (!source) {
        next();
        return;
      }
      const sourceStat = await existingFile(source);
      if (!sourceStat) {
        next();
        return;
      }
      const cached = cache.get(webpRel);
      const body =
        cached && cached.mtimeMs === sourceStat.mtimeMs
          ? cached.body
          : await convertRasterBuffer(source);
      cache.set(webpRel, { mtimeMs: sourceStat.mtimeMs, body });
      res.statusCode = 200;
      res.setHeader('Content-Type', 'image/webp');
      res.setHeader('Cache-Control', 'no-cache');
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      res.end(body);
    } catch (err) {
      next(err);
    }
  };
}

function prependMiddleware(
  server: ViteDevServer | PreviewServer,
  handler: Connect.NextHandleFunction
): void {
  server.middlewares.stack.unshift({ route: '', handle: handler });
}

/** Vite plugin that serves converted WebP files for published image URLs. */
export function siteImagesPlugin(options: { staticDir?: string; previewDir?: string } = {}): Plugin {
  const staticDir = options.staticDir ?? 'static';
  const previewDir = options.previewDir ?? '.svelte-kit/output/client';

  return {
    name: 'site-images',
    configureServer(server) {
      return () => {
        prependMiddleware(server, servePublishedWebp(path.resolve(staticDir), SITE_BASE));
      };
    },
    configurePreviewServer(server) {
      return () => {
        prependMiddleware(server, servePublishedWebp(path.resolve(previewDir), SITE_BASE));
      };
    }
  };
}
