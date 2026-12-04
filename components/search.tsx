'use client';

import { useFlexsearchStatic } from 'fumadocs-core/search/client/flexsearch-static';
import {
  SearchDialog,
  SearchDialogClose,
  SearchDialogContent,
  SearchDialogHeader,
  SearchDialogIcon,
  SearchDialogInput,
  SearchDialogList,
  SearchDialogOverlay,
} from 'fumadocs-ui/components/dialog/search';
import type { SharedProps } from 'fumadocs-ui/contexts/search';

/**
 * FlexSearch static search dialog. The index is generated at build time by
 * app/api/search/route.ts and fetched as a static file. No Orama, hosted
 * search, database, or persistent server is involved.
 */
export default function StaticSearchDialog({
  open,
  onOpenChange,
}: SharedProps) {
  const { search, onSearchChange, isLoading, data, error } =
    useFlexsearchStatic({
      from: '/api/search',
    });

  return (
    <SearchDialog
      open={open}
      onOpenChange={onOpenChange}
      search={search}
      onSearchChange={onSearchChange}
      isLoading={isLoading}
      data={data}
      error={error}
    >
      <SearchDialogOverlay />
      <SearchDialogContent>
        <SearchDialogHeader>
          <SearchDialogIcon />
          <SearchDialogInput />
          <SearchDialogClose />
        </SearchDialogHeader>
        <SearchDialogList />
      </SearchDialogContent>
    </SearchDialog>
  );
}
