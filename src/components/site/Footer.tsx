import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-16 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-8">
      <p>&copy; {new Date().getFullYear()} Emanuel Avina</p>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <Link href="/about" className="quiet-link">My story</Link>
        <Link href="/privacy" className="quiet-link">Privacy policy</Link>
        <Link href="/contact" className="quiet-link">Contact</Link>
      </div>
    </footer>
  );
}
