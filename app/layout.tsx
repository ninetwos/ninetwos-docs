import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { RootProvider } from 'fumadocs-ui/provider/next';
import StaticSearchDialog from '@/components/search';
import './global.css';

export const metadata: Metadata = {
  title: {
    default: 'NINETWOS Documentation',
    template: '%s | NINETWOS',
  },
  description:
    'Documentation for the NINETWOS public API, SDKs, CLI, MCP server, and CI integrations.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <RootProvider
          search={{
            SearchDialog: StaticSearchDialog,
          }}
        >
          {children}
        </RootProvider>
      </body>
    </html>
  );
}
