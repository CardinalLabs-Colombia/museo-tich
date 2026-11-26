import { defineConfig, passthroughImageService } from 'astro/config';
export default defineConfig({
  site: process.env.SITE_URL || 'https://example.github.io',
  base: process.env.BASE_PATH || '/',
  output: 'static',
  image: { service: passthroughImageService() }
});
