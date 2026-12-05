import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-24 text-center">
      <h1 className="text-4xl font-bold">NineTwos Documentation</h1>
      <p className="max-w-xl text-fd-muted-foreground">
        Static documentation scaffold built with Fumadocs and FlexSearch. API
        reference pages are generated from the canonical public contract at
        build time.
      </p>
      <div className="flex gap-4">
        <Link
          className="rounded-md bg-fd-primary px-4 py-2 text-fd-primary-foreground"
          href="/docs"
        >
          Read the docs
        </Link>
        <Link
          className="rounded-md border px-4 py-2"
          href="/docs/api-reference"
        >
          API reference
        </Link>
      </div>
    </main>
  );
}
