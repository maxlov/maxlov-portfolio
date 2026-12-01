// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

// SITE_URL / BASE_PATH can be overridden at build time (see README).
// Until the custom domain is live, the site is served from
// https://<user>.github.io/maxlov-portfolio/, which needs BASE_PATH=/maxlov-portfolio
export default defineConfig({
  site: process.env.SITE_URL || 'https://maxlov.dev',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'ignore',
  markdown: { shikiConfig: { theme: 'everforest-dark' } },
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Itim',
      cssVariable: '--font-display',
      weights: [400],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['sans-serif'],
    },
    {
      provider: fontProviders.google(),
      name: 'Work Sans',
      cssVariable: '--font-sans',
      weights: [400, 700],
      styles: ['normal', 'italic'],
      subsets: ['latin'],
      fallbacks: ['sans-serif'],
    },
  ],
});
