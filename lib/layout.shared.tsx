import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { NinetwosLogo } from '@/components/logo';

export const baseOptions: BaseLayoutProps = {
  nav: {
    title: <NinetwosLogo />,
    url: '/docs/',
  },
  links: [
    {
      text: 'Documentation',
      url: '/docs',
      active: 'nested-url',
    },
    {
      text: 'API Reference',
      url: '/docs/api-reference',
      active: 'nested-url',
    },
    {
      text: 'GitHub',
      url: 'https://github.com/ninetwos',
      external: true,
    },
  ],
};
