/**
 * GitHub Pages project base path (`https://rednaw.github.io/nihilplus/`).
 * Set to `''` if served from a custom domain root.
 */
export const SITE_BASE = '/nihilplus';

export const SITE_TITLE = 'NihilPlus';

/** Prefix an internal route path with SITE_BASE. Leaves external/mailto URLs untouched. */
export function sitePath(path: string, base = SITE_BASE): string {
  if (!path) return base ? `${base}/` : '/';
  if (/^(https?:\/\/|mailto:|#)/i.test(path)) return path;
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${base}${clean}`;
}

/** Resolve a static asset path (e.g. `assets/images/maloni.jpg`) under SITE_BASE. */
export function assetPath(path: string, base = SITE_BASE): string {
  if (!path) return '';
  if (/^(https?:\/\/|mailto:)/i.test(path)) return path;
  const normalized = path.replaceAll('\\', '/').replace(/^\.?\/+/, '');
  return `${base}/${normalized}`;
}
