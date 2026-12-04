import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { RootProvider } from 'fumadocs-ui/provider/next';
import StaticSearchDialog from '@/components/search';
import './global.css';

export const metadata: Metadata = {
  title: {
    default: 'NineTwos Docs',
    template: '%s | NineTwos Docs',
  },
  description:
    'NineTwos documentation scaffold. API reference is generated from the canonical public contract.',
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
