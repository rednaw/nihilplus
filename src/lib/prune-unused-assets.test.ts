import { mkdtemp, mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  collectReferencedPortraitAndLogoStems,
  pruneUnusedPortraitsAndLogos
} from './prune-unused-assets.ts';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

async function tempDir(prefix: string): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

describe('collectReferencedPortraitAndLogoStems', () => {
  it('reads people photos, footer logos, and markdown asset links', async () => {
    const contentDir = await tempDir('nihilplus-content-');
    await mkdir(path.join(contentDir, 'people'), { recursive: true });
    await mkdir(path.join(contentDir, 'pages'), { recursive: true });
    await writeFile(
      path.join(contentDir, 'people', 'ada.md'),
      '---\nimg: /assets/people/ada.jpg\n---\n'
    );
    await writeFile(
      path.join(contentDir, 'pages', 'footer.md'),
      'logos:\n  - image: /assets/logos/uva.png\n'
    );
    await writeFile(
      path.join(contentDir, 'pages', 'home.md'),
      'See ![group](assets/people/wu-photo.jpg).\n'
    );

    const referenced = await collectReferencedPortraitAndLogoStems(contentDir);
    expect([...referenced].sort()).toEqual(['logos/uva', 'people/ada', 'people/wu-photo']);
  });
});

describe('pruneUnusedPortraitsAndLogos', () => {
  it('removes unreferenced portraits and logos and leaves site images alone', async () => {
    const contentDir = await tempDir('nihilplus-content-');
    const siteDir = await tempDir('nihilplus-site-');
    await mkdir(path.join(contentDir, 'people'), { recursive: true });
    await writeFile(
      path.join(contentDir, 'people', 'ada.md'),
      '---\nimg: /assets/people/ada.jpg\n---\nlogo: /assets/logos/uva.png\n'
    );

    const peopleDir = path.join(siteDir, 'assets', 'people');
    const logosDir = path.join(siteDir, 'assets', 'logos');
    const siteAssets = path.join(siteDir, 'assets', 'site');
    await mkdir(peopleDir, { recursive: true });
    await mkdir(logosDir, { recursive: true });
    await mkdir(siteAssets, { recursive: true });
    await writeFile(path.join(peopleDir, 'ada.jpg'), 'keep');
    await writeFile(path.join(peopleDir, 'ada.webp'), 'keep-webp');
    await writeFile(path.join(peopleDir, 'unused.jpg'), 'drop');
    await writeFile(path.join(logosDir, 'uva.png'), 'keep');
    await writeFile(path.join(logosDir, 'nwo.jpg'), 'drop');
    await writeFile(path.join(siteAssets, 'landing.jpg'), 'keep');
    await writeFile(path.join(siteAssets, 'favicon.png'), 'keep');

    const result = await pruneUnusedPortraitsAndLogos({ siteDir, contentDir });
    expect(result.removed).toEqual(['assets/logos/nwo.jpg', 'assets/people/unused.jpg']);
    expect(result.kept).toEqual([
      'assets/logos/uva.png',
      'assets/people/ada.jpg',
      'assets/people/ada.webp'
    ]);

    expect(await readdir(peopleDir)).toEqual(expect.arrayContaining(['ada.jpg', 'ada.webp']));
    expect(await readdir(peopleDir)).not.toContain('unused.jpg');
    expect(await readdir(logosDir)).toEqual(['uva.png']);
    expect(await readdir(siteAssets)).toEqual(expect.arrayContaining(['landing.jpg', 'favicon.png']));
  });
});
