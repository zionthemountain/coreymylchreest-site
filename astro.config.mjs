import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://coreymylchreest.org',
  output: 'static',
  devToolbar: {
    enabled: false,
  },
  integrations: [
    sitemap({
      // Members-only static shells stay out of the sitemap.
      filter: (page) => !page.includes('/club/room'),
    }),
  ],
});
