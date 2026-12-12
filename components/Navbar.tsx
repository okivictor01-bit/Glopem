import Link from "next/link";
import churchConfig from "@/church.config";

export default function Navbar() {
  return (
    <header className="border-b">
      <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <img
            src={churchConfig.logoPath}
            alt={`${churchConfig.shortName} logo`}
            className="h-10 w-auto"
          />
          <span className="font-serif text-lg">{churchConfig.shortName}</span>
        </Link>
        <nav className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <Link href="/about">About</Link>
          <Link href="/sermons">Sermons</Link>
          <Link href="/events">Events</Link>
          <Link href="/departments">Departments</Link>
          <Link href="/give">Give</Link>
          <Link href="/contact">Contact</Link>
        </nav>
      </div>
    </header>
  );
}
