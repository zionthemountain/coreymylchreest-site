import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const siteUrl = (
  process.env.PUBLIC_SITE_URL || 'https://www.coreymylchreestofficial.com'
).replace(/\/$/, '');

export default defineConfig({
  site: siteUrl,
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
