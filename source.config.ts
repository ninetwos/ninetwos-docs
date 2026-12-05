import { defineDocs, defineConfig } from 'fumadocs-mdx/config';

export const docs = defineDocs({
  dir: 'content/docs',
});

export default defineConfig({
  mdxOptions: {
    // Keep generated reference MDX deterministic and reviewable.
    remarkNpmOptions: false,
  },
});
