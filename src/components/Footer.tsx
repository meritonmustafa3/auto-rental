import Link from "next/link";
import { RENTAL_COMPANY_NAME } from "@/lib/company";
import { BrandLogo } from "./BrandLogo";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border py-10">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 md:flex-row">
        <BrandLogo href="/" variant="default" />
        <p className="text-sm text-muted">
          © {new Date().getFullYear()} {RENTAL_COMPANY_NAME}. All rights reserved.
        </p>
        <Link href="/admin/login" className="text-xs text-muted transition hover:text-accent">
          Admin
        </Link>
      </div>
    </footer>
  );
}
