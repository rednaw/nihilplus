import { robotsTxt } from '#lib/sitemap.ts';

export const prerender = true;
export const trailingSlash = 'never';

export function GET() {
  return new Response(robotsTxt(), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  });
}
