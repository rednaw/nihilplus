import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import sharp from 'sharp';
import { afterEach, describe, expect, it } from 'vitest';
import type { Connect, Plugin } from 'vite';
import { SITE_BASE } from './site-config.ts';
import { siteImagesPlugin } from './site-images-plugin.ts';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

async function raster(color: string): Promise<Buffer> {
  return sharp({
    create: { width: 12, height: 8, channels: 3, background: color }
  })
    .jpeg()
    .toBuffer();
}

async function staticSite(files: Record<string, Buffer | string>): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), 'nihilplus-plugin-'));
  tempDirs.push(dir);
  for (const [rel, contents] of Object.entries(files)) {
    const full = path.join(dir, rel);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, contents);
  }
  return dir;
}

function pluginMiddleware(staticDir: string): Connect.NextHandleFunction {
  const plugin = siteImagesPlugin({ staticDir, previewDir: staticDir }) as Plugin & {
    configureServer: (server: {
      middlewares: { stack: Array<{ handle: Connect.NextHandleFunction }> };
    }) => () => void;
  };
  const server = { middlewares: { stack: [] as Array<{ handle: Connect.NextHandleFunction }> } };
  plugin.configureServer(server)();
  const handle = server.middlewares.stack[0]?.handle;
  if (!handle) throw new Error('site-images middleware was not installed');
  return handle;
}

async function withPluginServer(
  staticDir: string,
  run: (origin: string) => Promise<void>
): Promise<void> {
  const handle = pluginMiddleware(staticDir);
  const server = createServer((req: IncomingMessage, res: ServerResponse) => {
    handle(req, res, (err?: unknown) => {
      if (err) {
        res.statusCode = 500;
        res.end(err instanceof Error ? err.message : String(err));
        return;
      }
      res.statusCode = 599;
      res.end('next');
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  }
}

describe('siteImagesPlugin', () => {
  it('converts a published WebP URL from the JPEG source', async () => {
    const jpeg = await raster('#336699');
    const staticDir = await staticSite({ 'assets/site/landing.jpg': jpeg });
    await withPluginServer(staticDir, async (origin) => {
      const response = await fetch(`${origin}${SITE_BASE}/assets/site/landing.webp`);
      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toBe('image/webp');
      const body = Buffer.from(await response.arrayBuffer());
      expect(body.subarray(0, 4).toString()).toBe('RIFF');
      expect(body.subarray(8, 12).toString()).toBe('WEBP');
      expect((await sharp(body).metadata()).format).toBe('webp');
    });
  });

  it('reuses a cached conversion until the source file changes', async () => {
    const jpeg = await raster('#112233');
    const staticDir = await staticSite({ 'assets/people/ada.jpg': jpeg });
    const source = path.join(staticDir, 'assets/people/ada.jpg');
    await withPluginServer(staticDir, async (origin) => {
      const first = Buffer.from(
        await (await fetch(`${origin}${SITE_BASE}/assets/people/ada.webp`)).arrayBuffer()
      );
      const second = Buffer.from(
        await (await fetch(`${origin}${SITE_BASE}/assets/people/ada.webp`)).arrayBuffer()
      );
      expect(second.equals(first)).toBe(true);
      await writeFile(source, await raster('#abcdef'));
      const third = Buffer.from(
        await (await fetch(`${origin}${SITE_BASE}/assets/people/ada.webp`)).arrayBuffer()
      );
      expect(third.equals(first)).toBe(false);
    });
  });

  it('leaves the favicon PNG to the static middleware', async () => {
    const png = await sharp({
      create: { width: 8, height: 8, channels: 3, background: '#ffffff' }
    })
      .png()
      .toBuffer();
    const staticDir = await staticSite({ 'assets/site/favicon.png': png });
    await withPluginServer(staticDir, async (origin) => {
      const response = await fetch(`${origin}${SITE_BASE}/assets/site/favicon.png`);
      expect(response.status).toBe(599);
      expect(await response.text()).toBe('next');
    });
  });

  it('passes through when no source raster exists', async () => {
    const staticDir = await staticSite({});
    await mkdir(path.join(staticDir, 'assets'), { recursive: true });
    await withPluginServer(staticDir, async (origin) => {
      const response = await fetch(`${origin}${SITE_BASE}/assets/people/missing.webp`);
      expect(response.status).toBe(599);
    });
  });

  it('fails when jpg and png sources share a stem', async () => {
    const jpeg = await raster('#445566');
    const png = await sharp(jpeg).png().toBuffer();
    const staticDir = await staticSite({
      'assets/logos/uva.jpg': jpeg,
      'assets/logos/uva.png': png
    });
    await withPluginServer(staticDir, async (origin) => {
      const response = await fetch(`${origin}${SITE_BASE}/assets/logos/uva.webp`);
      expect(response.status).toBe(500);
      expect(await response.text()).toMatch(/stem collision/);
    });
  });
});
