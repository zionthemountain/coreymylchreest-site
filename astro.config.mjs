import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://www.coreymylchreestofficial.com',
  output: 'static',
  devToolbar: {
    enabled: false,
  },
  integrations: [
    sitemap({
      // Members-only and admin routes stay out of the sitemap.
      filter: (page) =>
        !page.includes('/club/room') &&
        !page.includes('/club/join') &&
        !page.includes('/admin'),
    }),
  ],
});
