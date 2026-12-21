import { defineConfig } from 'astro/config';

// The publish workflow fills these in from the GitHub Pages settings, so a new
// domain needs no change here.
export default defineConfig({
  site: process.env.SITE_URL || 'http://localhost:4321',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
});
