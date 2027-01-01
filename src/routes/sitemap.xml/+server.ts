import { eventPages, seminarPages } from '#lib/server/content.ts';
import { publicSitemapPaths, sitemapXml } from '#lib/sitemap.ts';

export const prerender = true;
export const trailingSlash = 'never';

export function GET() {
  const xml = sitemapXml(
    publicSitemapPaths(
      seminarPages.map((seminar) => seminar.slug),
      eventPages.map((event) => event.slug)
    )
  );
  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' }
  });
}
