import { publishedRasterRel } from './published-images.ts';

/**
 * GitHub Pages project base path (`https://rednaw.github.io/nihilplus/`).
 * Set to `''` if served from a custom domain root.
 */
export const SITE_BASE = '/nihilplus';

export const SITE_TITLE = 'NihilPlus';

export const SITE_ORIGIN = 'https://rednaw.github.io';

/** Source path of the landing photo; published URLs use the WebP file. */
export const LANDING_IMAGE = 'assets/site/landing.jpg';

/** Absolute URL for a site path, used in canonical and social tags. */
export function canonicalUrl(path: string, origin = SITE_ORIGIN, base = SITE_BASE): string {
  return `${origin}${sitePath(path, base)}`;
}

/** Drop SITE_BASE from a browser pathname so it can be passed to `sitePath`. */
export function stripSiteBase(pathname: string, base = SITE_BASE): string {
  if (!base) return pathname || '/';
  if (pathname === base) return '/';
  if (pathname.startsWith(`${base}/`)) {
    const rest = pathname.slice(base.length);
    return rest.startsWith('/') ? rest : `/${rest}`;
  }
  return pathname || '/';
}

/** Prefix an internal route path with SITE_BASE. Leaves external/mailto URLs untouched. */
export function sitePath(path: string, base = SITE_BASE): string {
  if (!path) return base ? `${base}/` : '/';
  if (/^(https?:\/\/|mailto:|#)/i.test(path)) return path;
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${base}${clean}`;
}

/** Resolve a static asset path (e.g. `assets/people/photo.jpg`) under SITE_BASE. */
export function assetPath(path: string, base = SITE_BASE): string {
  if (!path) return '';
  if (/^(https?:\/\/|mailto:)/i.test(path)) return path;
  const normalized = publishedRasterRel(path.replaceAll('\\', '/').replace(/^\.?\/+/, ''));
  return `${base}/${normalized}`;
}

/** Absolute URL for a static asset, used in Open Graph tags and the sitemap. */
export function absoluteAssetUrl(
  path: string,
  origin = SITE_ORIGIN,
  base = SITE_BASE
): string {
  return `${origin}${assetPath(path, base)}`;
}
