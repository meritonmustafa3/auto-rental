import Link from "next/link";
import { BrandLogo } from "./BrandLogo";

export function Navbar() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 glass">
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <BrandLogo href="/" variant="navbar" />
        <div className="hidden items-center gap-8 text-sm text-muted md:flex">
          <a href="#fleet" className="transition hover:text-foreground">
            Fleet
          </a>
          <a href="#how-it-works" className="transition hover:text-foreground">
            How it works
          </a>
        </div>
        <a
          href="#fleet"
          className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-white transition hover:bg-accent-hover"
        >
          Book now
        </a>
      </nav>
    </header>
  );
}
