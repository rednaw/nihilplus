import { cpSync, existsSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

const ADMIN_OUT = 'build/admin';
const PREVIEW_ADMIN = '.svelte-kit/output/client/admin';

/** Copy the admin bundle into the SvelteKit preview tree. */
function copyAdminToPreview(): Plugin {
  return {
    name: 'copy-admin-preview',
    closeBundle() {
      if (!existsSync('.svelte-kit/output/client')) return;
      if (existsSync(`${ADMIN_OUT}/cms.js`)) {
        cpSync(`${ADMIN_OUT}/cms.js`, `${PREVIEW_ADMIN}/cms.js`);
      }
      if (existsSync(`${ADMIN_OUT}/cms`)) {
        cpSync(`${ADMIN_OUT}/cms`, `${PREVIEW_ADMIN}/cms`, { recursive: true });
      }
    }
  };
}

export default defineConfig({
  publicDir: false,
  base: './',
  plugins: [copyAdminToPreview()],
  build: {
    outDir: ADMIN_OUT,
    emptyOutDir: false,
    chunkSizeWarningLimit: 4000,
    rolldownOptions: {
      input: 'src/admin/main.ts',
      output: {
        entryFileNames: 'cms.js',
        chunkFileNames: 'cms/[name]-[hash].js',
        assetFileNames: 'cms/[name]-[hash][extname]'
      }
    }
  }
});
