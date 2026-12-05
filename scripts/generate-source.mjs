#!/usr/bin/env node
/**
 * Generate the Fumadocs collection index (.source/) for TypeScript and other
 * tooling that runs before `next build`.
 *
 * The Next.js build also generates this index through createMDX(); this script
 * makes `npm run typecheck` independent of build ordering in CI.
 */
import { postInstall } from 'fumadocs-mdx/next';

await postInstall();
