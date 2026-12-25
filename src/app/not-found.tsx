import Link from "next/link";

export default function NotFound() {
  return (
    <main data-phase="night" className="flex min-h-[100svh] flex-col items-start justify-end gap-6 px-5 pb-16 sm:px-10">
      <h1 className="max-w-4xl text-6xl font-semibold leading-[0.95] tracking-[-0.035em] sm:text-9xl">
        Off the map
      </h1>
      <p className="max-w-md text-lg text-muted">
        There is no place at this address. Go home, then search for a country or its capital.
      </p>
      <Link href="/" className="rounded-full bg-ink px-6 py-3 font-semibold text-canvas">
        Go to the world clock
      </Link>
    </main>
  );
}
