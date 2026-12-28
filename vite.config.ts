/// <reference types="vitest/config" />
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, type Plugin } from 'vite';
import { parseBibtexWithDiagnostics } from './src/lib/bibtex.ts';
import { parseFrontmatter } from './src/lib/frontmatter.ts';
import { renderInlineMarkdown, renderMarkdown, renderMathInText } from './src/lib/markdown.ts';
import { SITE_BASE } from './src/lib/site-config.ts';

/** Turn `src/content/**\/*.md` imports into pre-rendered `{ data, body, bodyHtml, ... }` at build time. */
function contentMarkdownPlugin(): Plugin {
  return {
    name: 'content-markdown',
    transform(code, id) {
      const file = (id.split('\0').pop() ?? id).split('?')[0];
      if (!file.endsWith('.md') || !/[/\\]src[/\\]content[/\\]/.test(file)) return;
      const doc = parseFrontmatter(code, file);
      const compiled = {
        data: doc.data,
        bodyHtml: renderMarkdown(doc.body),
        titleHtml: typeof doc.data.title === 'string' ? renderInlineMarkdown(doc.data.title) : '',
        locationHtml:
          typeof doc.data.location === 'string' ? renderInlineMarkdown(doc.data.location) : '',
        summaryHtml:
          typeof doc.data.summary === 'string' ? renderMarkdown(doc.data.summary) : '',
        registrationNoteHtml:
          typeof doc.data.registration_note === 'string'
            ? renderInlineMarkdown(doc.data.registration_note)
            : '',
        columnsHtml: Array.isArray(doc.data.columns)
          ? doc.data.columns
              .map((col) => {
                if (typeof col === 'string') return renderMarkdown(col);
                if (col && typeof col === 'object' && typeof (col as { content?: unknown }).content === 'string') {
                  return renderMarkdown((col as { content: string }).content);
                }
                return '';
              })
              .filter(Boolean)
          : []
      };
      return {
        code: `export default ${JSON.stringify(compiled)};`,
        map: { mappings: '' }
      };
    }
  };
}

/** Turn `src/content/*.bib` imports into parsed & math-rendered publication arrays at build time. */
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
      const compiled = entries.map((entry) => {
        try {
          return {
            ...entry,
            titleHtml: renderMathInText(entry.title),
            abstractHtml: renderMarkdown(entry.abstract)
          };
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          throw new Error(`${file} [${entry.key}]: ${message}`);
        }
      });
      return {
        code: `export default ${JSON.stringify(compiled)};`,
        map: { mappings: '' }
      };
    }
  };
}

export default defineConfig({
  plugins: [
    contentMarkdownPlugin(),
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
        fallback: '404.html',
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
