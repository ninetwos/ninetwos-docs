const destination = '/docs/';

export default function HomePage() {
  return (
    <>
      <meta httpEquiv="refresh" content={`0;url=${destination}`} />
      <link rel="canonical" href="https://docs.ninetwos.com/docs/" />
      <script
        dangerouslySetInnerHTML={{
          __html: `window.location.replace(${JSON.stringify(destination)});`,
        }}
      />
      <main>
        <a className="sr-only" href={destination}>
          Continue to the NineTwo's documentation.
        </a>
      </main>
    </>
  );
}
