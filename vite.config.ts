/// <reference types="vitest/config" />
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, type Plugin, type ViteDevServer } from 'vite';
import { parseBibtexWithDiagnostics } from './src/lib/bibtex.ts';
import { parseFrontmatter } from './src/lib/frontmatter.ts';
import { renderInlineMarkdown, renderMarkdown, renderMathInText } from './src/lib/markdown.ts';
import { SITE_BASE } from './src/lib/site-config.ts';

const ADMIN_CMS_PATH = `${SITE_BASE}/admin/cms.js`;

/** Serve the unbundled admin entry at `/admin/cms.js` during `vite dev`. */
function adminCmsDevPlugin(): Plugin {
  return {
    name: 'admin-cms-dev',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split('?')[0];
        if (url === `${SITE_BASE}/admin` || url === `${SITE_BASE}/admin/`) {
          req.url = `${SITE_BASE}/admin/index.html`;
          next();
          return;
        }
        if (url !== ADMIN_CMS_PATH) {
          next();
          return;
        }
        try {
          const transformed = await server.transformRequest('/src/admin/main.ts');
          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/javascript');
          res.end(transformed?.code ?? '');
        } catch (err) {
          next(err);
        }
      });
    }
  };
}

function renderInlineField(value: unknown): string {
  return typeof value === 'string' && value ? renderInlineMarkdown(value) : '';
}

function compileDays(raw: unknown): unknown {
  if (!Array.isArray(raw)) return raw;
  return raw.map((day) => {
    if (!day || typeof day !== 'object') return day;
    const item = day as Record<string, unknown>;
    const rows = Array.isArray(item.rows)
      ? item.rows.map((row) => {
          if (!row || typeof row !== 'object') return row;
          const entry = row as Record<string, unknown>;
          return { ...entry, titleHtml: renderInlineField(entry.title) };
        })
      : item.rows;
    return { ...item, headingHtml: renderInlineField(item.heading), rows };
  });
}

function compileEmbeds(raw: unknown): unknown {
  if (!Array.isArray(raw)) return raw;
  return raw.map((embed) => {
    if (!embed || typeof embed !== 'object') return embed;
    const item = embed as Record<string, unknown>;
    return { ...item, titleHtml: renderInlineField(item.title) };
  });
}

/** Turn `src/content/**\/*.md` imports into pre-rendered `{ data, body, bodyHtml, ... }` at build time. */
function contentMarkdownPlugin(): Plugin {
  return {
    name: 'content-markdown',
    transform(code, id) {
      const file = (id.split('\0').pop() ?? id).split('?')[0];
      if (!file.endsWith('.md') || !/[/\\]src[/\\]content[/\\]/.test(file)) return;
      const doc = parseFrontmatter(code, file);
      const compiled = {
        data: {
          ...doc.data,
          days: compileDays(doc.data.days),
          embeds: compileEmbeds(doc.data.embeds)
        },
        bodyHtml: renderMarkdown(doc.body),
        titleHtml: typeof doc.data.title === 'string' ? renderInlineMarkdown(doc.data.title) : '',
        headingHtml:
          typeof doc.data.heading === 'string' ? renderInlineMarkdown(doc.data.heading) : '',
        nameHtml: typeof doc.data.name === 'string' ? renderInlineMarkdown(doc.data.name) : '',
        pageTitleHtml: renderInlineMarkdown(
          typeof doc.data.page_title === 'string' && doc.data.page_title
            ? doc.data.page_title
            : typeof doc.data.name === 'string'
              ? doc.data.name
              : ''
        ),
        subtitleHtml:
          typeof doc.data.subtitle === 'string' ? renderInlineMarkdown(doc.data.subtitle) : '',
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
    adminCmsDevPlugin(),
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
        entries: ['*'],
        handleHttpError: 'warn',
        handleUnseenRoutes: ({ routes }) => {
          const allowed = new Set(['/experiments/[slug]', '/seminars/[slug]', '/workshops/[slug]']);
          const unexpected = routes.filter((route) => !allowed.has(route));
          if (unexpected.length > 0) {
            throw new Error(
              `The following routes were not prerendered:\n${unexpected.map((route) => `- ${route}`).join('\n')}`
            );
          }
        }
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
