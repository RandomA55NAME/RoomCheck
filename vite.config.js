import { defineConfig } from 'vite';

// Allow dev-server access via any host (needed for localtunnel when testing
// on a phone). The production build is unaffected.
export default defineConfig({
  server: {
    allowedHosts: true,
  },
});
