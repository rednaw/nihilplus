import { describe, expect, it } from 'vitest';
import { publicSitemapPaths, robotsTxt, sitemapXml } from './sitemap.ts';

describe('publicSitemapPaths', () => {
  it('lists the public sections and detail pages', () => {
    expect(publicSitemapPaths(['talk-one'], ['workshop'])).toEqual([
      '/',
      '/news/',
      '/publications/',
      '/seminars/',
      '/events/',
      '/people/',
      '/contact/',
      '/seminars/talk-one/',
      '/events/workshop/'
    ]);
  });
});

describe('sitemapXml', () => {
  it('writes absolute URLs from origin and base', () => {
    const xml = sitemapXml(['/', '/news/'], 'https://example.org', '/nihilplus');
    expect(xml).toContain('<loc>https://example.org/nihilplus/</loc>');
    expect(xml).toContain('<loc>https://example.org/nihilplus/news/</loc>');
    expect(xml).not.toContain('/admin');
  });

  it('drops the project prefix when the site is served from the origin root', () => {
    const xml = sitemapXml(['/people/'], 'https://nihilplus.example', '');
    expect(xml).toContain('<loc>https://nihilplus.example/people/</loc>');
  });
});

describe('robotsTxt', () => {
  it('points at the sitemap and keeps admin off the crawl list', () => {
    const text = robotsTxt('https://rednaw.github.io', '/nihilplus');
    expect(text).toContain('Sitemap: https://rednaw.github.io/nihilplus/sitemap.xml');
    expect(text).toContain('Disallow: /nihilplus/admin/');
  });
});
