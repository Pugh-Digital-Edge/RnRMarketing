import { defineConfig } from 'astro/config';

import icon from "astro-icon";

import tailwind from "@astrojs/tailwind";

import sitemap from "@astrojs/sitemap";

// https://astro.build/config
export default defineConfig({
  site: 'https://remediationrestorationmarketing.com',
  // Ship each static page's styles in the first response. This removes the
  // render-blocking CSS requests that delayed the first mobile paint.
  build: { inlineStylesheets: 'always' },
  integrations: [
    icon(),
    tailwind(),
    sitemap({
      // The CMS is an editorial interface, not a public content page.
      // Paid-search landing pages are excluded too: they exist only for ad traffic
      // and would otherwise compete with the service pages on the same terms.
      filter: (page) => {
        const pathname = new URL(page).pathname;
        return !['/admin', '/admin/', '/privacy/', '/campaign-manager-privacy/', '/tos/', '/thank-you/', '/restoration-marketing/', '/website-audit/', '/resources/ai-visibility-checklist/', '/resources/ai-visibility-checklist/download/'].includes(pathname);
      },
      // postbuild-aeo adds the same editorial dates as each page's WebPage JSON-LD.
    }),
  ],
  trailingSlash: "always",
});
