/** Raster suffixes that the site publishes as WebP. */
export const CONVERTIBLE_RASTER_RE = /\.(jpe?g|png)$/i;

const SKIP_BASENAMES = new Set(['favicon.jpg', 'favicon.jpeg', 'favicon.png']);

function basenameOf(path: string): string {
  const posix = path.replaceAll('\\', '/');
  return posix.slice(posix.lastIndexOf('/') + 1);
}

/** True when this filename is a JPEG or PNG that the site converts to WebP. */
export function isConvertibleRaster(path: string): boolean {
  const base = basenameOf(path);
  if (SKIP_BASENAMES.has(base.toLowerCase())) return false;
  return CONVERTIBLE_RASTER_RE.test(base);
}

/** Published path for a static asset. Convertible rasters become `.webp`; the favicon stays PNG. */
export function publishedRasterRel(path: string): string {
  const posix = path.replaceAll('\\', '/');
  if (!isConvertibleRaster(posix)) return posix;
  return posix.replace(CONVERTIBLE_RASTER_RE, '.webp');
}

/** Original `static/` names that can produce this published `.webp` path. */
export function sourceRasterCandidates(publishedRel: string): string[] {
  const posix = publishedRel.replaceAll('\\', '/');
  if (!posix.toLowerCase().endsWith('.webp')) return [posix];
  const stem = posix.slice(0, -'.webp'.length);
  return [`${stem}.jpg`, `${stem}.jpeg`, `${stem}.png`, posix];
}
