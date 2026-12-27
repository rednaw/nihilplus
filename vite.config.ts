/// <reference types="vitest/config" />
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, type Plugin } from 'vite';
import { parse as parseYaml } from 'yaml';
import { parseBibtexWithDiagnostics } from './src/lib/bibtex.ts';
import { SITE_BASE } from './src/lib/site-config.ts';

/** Turn `src/content/*.yml` imports into JS objects at build time. */
function yamlDataPlugin(): Plugin {
  return {
    name: 'yaml-data',
    transform(code, id) {
      const file = (id.split('\0').pop() ?? id).split('?')[0];
      if (!file.endsWith('.yml') && !file.endsWith('.yaml')) return;
      return {
        code: `export default ${JSON.stringify(parseYaml(code))};`,
        map: { mappings: '' }
      };
    }
  };
}

/** Turn `src/content/*.bib` imports into parsed publication arrays at build time. */
function bibtexDataPlugin(): Plugin {
  return {
    name: 'bibtex-data',
    transform(code, id) {
      const file = (id.split('\0').pop() ?? id).split('?')[0];
      if (!file.endsWith('.bib')) return;
      const { entries, diagnostics } = parseBibtexWithDiagnostics(code);
      if (diagnostics.length > 0) {
        const details = diagnostics
          .map((d) => `${file}:${d.line}${d.key ? ` [${d.key}]` : ''}: ${d.message}`)
          .join('\n');
        throw new Error(`Invalid BibTeX:\n${details}`);
      }
      return {
        code: `export default ${JSON.stringify(entries)};`,
        map: { mappings: '' }
      };
    }
  };
}

export default defineConfig({
  plugins: [
    yamlDataPlugin(),
    bibtexDataPlugin(),
    sveltekit({
      compilerOptions: {
        runes: ({ filename }) =>
          filename.split(/[/\\]/).includes('node_modules') ? undefined : true
      },
      paths: { base: SITE_BASE, relative: false },
      adapter: adapter({
        pages: 'build',
        assets: 'build',
        fallback: undefined,
        precompress: false,
        strict: true
      }),
      prerender: {
        entries: ['*']
      }
    })
  ],
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include: ['src/lib/**/*.ts'],
      exclude: ['src/lib/**/*.test.ts']
    }
  }
});
