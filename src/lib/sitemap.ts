import { canonicalUrl, SITE_BASE, SITE_ORIGIN, sitePath } from './site-config.ts';

export const PUBLIC_PATHS = [
  '/',
  '/news/',
  '/publications/',
  '/seminars/',
  '/events/',
  '/people/',
  '/contact/'
] as const;

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

/** Public site paths, including seminar and event detail pages. */
export function publicSitemapPaths(
  seminarSlugs: string[] = [],
  eventSlugs: string[] = []
): string[] {
  return [
    ...PUBLIC_PATHS,
    ...seminarSlugs.map((slug) => `/seminars/${slug}/`),
    ...eventSlugs.map((slug) => `/events/${slug}/`)
  ];
}

/** Sitemap XML whose loc values follow SITE_ORIGIN and SITE_BASE. */
export function sitemapXml(
  paths: string[],
  origin = SITE_ORIGIN,
  base = SITE_BASE
): string {
  const urls = paths
    .map((path) => `  <url><loc>${escapeXml(canonicalUrl(path, origin, base))}</loc></url>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

/** robots.txt that points at the sitemap. Public pages stay noindex until launch. */
export function robotsTxt(origin = SITE_ORIGIN, base = SITE_BASE): string {
  const admin = sitePath('/admin/', base);
  const sitemap = `${origin}${sitePath('/sitemap.xml', base)}`;
  return `User-agent: *
Allow: /
Disallow: ${admin}
Sitemap: ${sitemap}
`;
}
