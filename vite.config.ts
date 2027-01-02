/// <reference types="vitest/config" />
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, type Plugin, type ViteDevServer } from 'vite';
import { validatePapersFile, validateRenderedContent } from './src/admin/validate-content.ts';
import { parseBibtexWithDiagnostics } from './src/lib/bibtex.ts';
import { parseFrontmatter } from './src/lib/frontmatter.ts';
import { renderInlineMarkdown, renderMarkdown, renderMathInText } from './src/lib/markdown.ts';
import { SITE_BASE } from './src/lib/site-config.ts';
import { siteImagesPlugin } from './src/lib/site-images-plugin.ts';

const ADMIN_CMS_PATH = `${SITE_BASE}/admin/cms.js`;

function contentTarget(file: string): { collection: string; file?: string } | undefined {
  const posix = file.replaceAll('\\', '/');
  const match = posix.match(/\/src\/content\/([^/]+)\/([^/]+\.md)$/);
  if (!match) return undefined;
  const [, folder, name] = match;
  if (folder === 'pages') return { collection: 'pages', file: name.replace(/\.md$/i, '') };
  if (folder === 'news' || folder === 'seminars' || folder === 'events' || folder === 'people') {
    return { collection: folder };
  }
  return undefined;
}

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

function inlineHtml(value: unknown): string {
  return typeof value === 'string' ? renderInlineMarkdown(value) : '';
}

function blockHtml(value: unknown): string {
  return typeof value === 'string' ? renderMarkdown(value) : '';
}

function compileColumnsHtml(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((col) => {
      if (typeof col === 'string') return renderMarkdown(col);
      if (col && typeof col === 'object' && typeof (col as { content?: unknown }).content === 'string') {
        return renderMarkdown((col as { content: string }).content);
      }
      return '';
    })
    .filter(Boolean);
}

function compileMarkdownHtml(
  collection: string | undefined,
  file: string | undefined,
  data: Record<string, unknown>,
  body: string
) {
  const compiled = {
    data,
    bodyHtml: '',
    titleHtml: '',
    headingHtml: '',
    nameHtml: '',
    subtitleHtml: '',
    descriptionHeadingHtml: '',
    newsHeadingHtml: '',
    locationHtml: '',
    summaryHtml: '',
    columnsHtml: [] as string[],
    fundingHtml: ''
  };
  const all = !collection;
  if (all || collection !== 'people') compiled.bodyHtml = renderMarkdown(body);
  if (all || collection === 'news' || collection === 'seminars' || collection === 'events') {
    compiled.titleHtml = inlineHtml(data.title);
  }
  if (all || collection === 'pages') compiled.headingHtml = inlineHtml(data.heading);
  if (all || (collection === 'pages' && (file === 'contact' || file === 'home'))) {
    compiled.subtitleHtml = inlineHtml(data.subtitle);
  }
  if (all || (collection === 'pages' && file === 'home')) {
    compiled.descriptionHeadingHtml = inlineHtml(data.description_heading);
    compiled.newsHeadingHtml = inlineHtml(data.news_heading);
  }
  if (all || (collection === 'pages' && file === 'contact')) {
    compiled.columnsHtml = compileColumnsHtml(data.columns);
  }
  if (all || (collection === 'pages' && file === 'footer')) {
    compiled.fundingHtml = blockHtml(data.funding);
  }
  if (all || collection === 'seminars' || collection === 'events') {
    compiled.locationHtml = inlineHtml(data.location);
  }
  return compiled;
}

/** Turn `src/content/**\/*.md` imports into pre-rendered `{ data, bodyHtml, ... }` at build time. */
function contentMarkdownPlugin(): Plugin {
  return {
    name: 'content-markdown',
    transform(code, id) {
      const file = (id.split('\0').pop() ?? id).split('?')[0];
      if (!file.endsWith('.md') || !/[/\\]src[/\\]content[/\\]/.test(file)) return;
      const doc = parseFrontmatter(code, file);
      const target = contentTarget(file);
      if (target) {
        const errors = validateRenderedContent(target.collection, target.file, {
          ...doc.data,
          body: doc.body
        });
        if (errors) {
          const details = Object.entries(errors)
            .map(([field, message]) => `${file}: ${field}: ${message}`)
            .join('\n');
          throw new Error(`Invalid content:\n${details}`);
        }
      }
      const compiled = compileMarkdownHtml(target?.collection, target?.file, doc.data, doc.body);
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
      const paperErrors = validatePapersFile({ body: code });
      if (paperErrors) {
        throw new Error(`Invalid BibTeX in ${file}:\n${paperErrors.body}`);
      }
      const { entries } = parseBibtexWithDiagnostics(code);
      const compiled = entries.map((entry) => ({
        ...entry,
        titleHtml: renderMathInText(entry.title),
        abstractHtml: renderMarkdown(entry.abstract)
      }));
      return {
        code: `export default ${JSON.stringify(compiled)};`,
        map: { mappings: '' }
      };
    }
  };
}

const BUILD_ONLY_MODULE_RE =
  /\/(?:node_modules\/(?:katex|marked)\/.*\.m?js|src\/lib\/(?:bibtex|markdown)\.ts)$/;

/** Fail the build when a public page would ship KaTeX, marked, or the BibTeX parser. */
function buildOnlyModulesPlugin(): Plugin {
  return {
    name: 'build-only-modules',
    generateBundle(_options, bundle) {
      if (this.environment.name !== 'client') return;
      const leaks = Object.values(bundle).flatMap((chunk) =>
        chunk.type === 'chunk'
          ? Object.entries(chunk.modules)
              .filter(([id, mod]) => mod.renderedLength > 0 && BUILD_ONLY_MODULE_RE.test(id.replaceAll('\\', '/')))
              .map(([id]) => `- ${id} in ${chunk.fileName}`)
          : []
      );
      if (leaks.length > 0) {
        this.error(`Build-only modules reached the public site:\n${leaks.join('\n')}`);
      }
    }
  };
}

export default defineConfig({
  plugins: [
    adminCmsDevPlugin(),
    contentMarkdownPlugin(),
    bibtexDataPlugin(),
    buildOnlyModulesPlugin(),
    siteImagesPlugin(),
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
          const allowed = new Set(['/seminars/[slug]', '/events/[slug]']);
          const unexpected = routes.filter((route) => !allowed.has(route));
          if (unexpected.length > 0) {
            throw new Error(
              `The following routes were not prerendered:\n${unexpected.map((route) => `- ${route}`).join('\n')}`
            );
          }
        }
      },
      // GitHub Pages cannot set headers. Hash mode emits a meta CSP and hashes
      // SvelteKit's inline scripts and styles. /admin/ is static HTML with its own policy.
      csp: {
        mode: 'hash',
        directives: {
          'default-src': ['none'],
          'base-uri': ['self'],
          'form-action': ['self'],
          'script-src': ['self'],
          'style-src': ['self'],
          'style-src-attr': ['unsafe-inline'],
          'img-src': ['self'],
          'font-src': ['self'],
          'connect-src': ['self'],
          'media-src': ['self'],
          'frame-src': ['none'],
          'object-src': ['none'],
          'worker-src': ['none'],
          'manifest-src': ['self']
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
      include: ['src/lib/**/*.ts', 'src/admin/**/*.ts'],
      exclude: ['src/lib/**/*.test.ts', 'src/admin/**/*.test.ts']
    }
  }
});
