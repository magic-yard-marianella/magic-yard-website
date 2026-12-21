import { defineConfig } from 'astro/config';

// Στο GitHub τα συμπληρώνει το workflow από τις ρυθμίσεις του Pages,
// οπότε αλλαγή domain δεν χρειάζεται αλλαγή εδώ.
export default defineConfig({
  site: process.env.SITE_URL || 'http://localhost:4321',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
});
