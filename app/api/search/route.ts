import { flexsearchFromSource } from 'fumadocs-core/search/flexsearch';
import { source } from '@/lib/source';

export const dynamic = 'force-static';
export const revalidate = false;

/**
 * Static FlexSearch index. `next build` with `output: 'export'` writes this
 * route to a static file, which the browser search dialog fetches.
 */
export const { staticGET: GET } = flexsearchFromSource(source);
