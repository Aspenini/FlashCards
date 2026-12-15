import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    // The offline shell is also served for nested, non-prerendered URLs.
    paths: { relative: false },
    adapter: adapter({
      pages: 'dist',
      assets: 'dist',
      fallback: '404.html',
      precompress: false,
      strict: true,
    }),
    alias: {
      $domain: 'src/lib/domain',
    },
  },
};

export default config;
