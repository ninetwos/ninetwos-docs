import { createMDX } from 'fumadocs-mdx/next';

const withMDX = createMDX();

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  output: 'export',
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  // The documentation site is fully static. No server runtime, database, or
  // hosted search service is required.
  env: {
    NINETWOS_DOCS_SCAFFOLD: '1',
  },
};

export default withMDX(config);
