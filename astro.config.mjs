import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://coreymylchreest.org',
  output: 'static',
  integrations: [sitemap()],
});
