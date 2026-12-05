import Image from 'next/image';

const wordmark = {
  width: 3919,
  height: 600,
};

export function NinetwosLogo() {
  return (
    <span className="inline-flex items-center" aria-label="NINETWOS">
      <Image
        src="/media/ninetwos-black.svg"
        alt="NINETWOS"
        width={wordmark.width}
        height={wordmark.height}
        className="h-6 w-auto dark:hidden"
        priority
      />
      <Image
        src="/media/ninetwos-white.svg"
        alt="NINETWOS"
        width={wordmark.width}
        height={wordmark.height}
        className="hidden h-6 w-auto dark:block"
        priority
      />
    </span>
  );
}