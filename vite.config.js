import { defineConfig } from 'vite';

// Allow dev-server access via any host (needed for localtunnel when testing
// on a phone). The production build is unaffected.
// Three pages: the main app (index.html) plus the stand-alone homepage and
// Comparison Studio, so all three are in the production build (dist/).
export default defineConfig({
  server: {
    allowedHosts: true,
  },
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        home: 'home.html',
        compare: 'compare.html',
      },
    },
  },
});
