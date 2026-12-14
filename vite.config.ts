import { defineConfig, type Plugin } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
// @ts-expect-error: plain .mjs modules shared with the production server
import { openStore } from './server/store.mjs';
// @ts-expect-error: as above
import { createApi } from './server/api.mjs';

// The dev server answers the API with the production code, on its own file in data/. Cloudflare
// Access is not in front of a laptop, so the create side is open here — exactly what
// ARCANUM_OPEN=1 does for the production server.
function server(): Plugin {
  let api: { handle(req: unknown, res: unknown, url: URL, access: { mayCreate: boolean }): Promise<boolean> } | null = null;
  const middleware = async (req: any, res: any, next: (error?: unknown) => void) => {
    try {
      api ??= createApi({ store: openStore('data/dev.sqlite') });
      const url = new URL(req.url ?? '/', 'http://localhost');
      if (await api!.handle(req, res, url, { mayCreate: true })) return;
      next();
    } catch (error) {
      next(error);
    }
  };
  return {
    name: 'arcanum-server',
    configureServer: (s) => void s.middlewares.use(middleware),
    configurePreviewServer: (s) => void s.middlewares.use(middleware),
  };
}

export default defineConfig({
  plugins: [svelte(), server()],
  // 8100 is the NAS port (development/.claude/skills/portainer/ports.json); locally beside it.
  server: { port: 8110, strictPort: true },
  preview: { port: 8111, strictPort: true },
  build: {
    target: 'es2022',
    cssTarget: ['chrome123', 'safari17.5', 'firefox120'],
    // The CSP allows fonts from 'self' only, not data: (learnings/toolchain.md).
    assetsInlineLimit: 0,
  },
});
