import type { OpenAPIPageProps_Spec } from 'fumadocs-openapi/ui';
import { openapi } from '@/lib/openapi';
import { OpenAPIPageClient } from './openapi-client';

type OpenAPIPageProps = Omit<OpenAPIPageProps_Spec, 'payload'>;

/**
 * Server component used by generated MDX. It resolves the bundled contract at
 * build time so static export needs no runtime API, proxy, or server.
 */
export async function OpenAPIPage(props: OpenAPIPageProps) {
  const document = props.document ?? 'ninetwos-public';
  const schema = await openapi.getSchema(document);

  return (
    <OpenAPIPageClient
      {...props}
      document={document}
      payload={{ bundled: schema.bundled }}
    />
  );
}
