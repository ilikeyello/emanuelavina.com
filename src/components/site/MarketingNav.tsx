"use client";

import { SignedIn, UserButton, OrganizationSwitcher } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ScrambleLink from "./ScrambleLink";

// Header for every page except the home screen.
export default function MarketingNav() {
  const pathname = usePathname() ?? "";
  const inPortal = pathname.startsWith("/dashboard");

  return (
    <header className="relative z-50 mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 pb-4 pt-[calc(env(safe-area-inset-top)+1.25rem)] sm:px-8">
      <Link href="/" className="wordmark">Emanuel Avina</Link>
      <nav className="flex items-center gap-6 sm:gap-8">
        <ScrambleLink href="/projects">Projects</ScrambleLink>
        <ScrambleLink href="/contact">Contact</ScrambleLink>
        {!inPortal && <ScrambleLink href="/dashboard/client-portal">Log in</ScrambleLink>}
        <SignedIn>
          <div className="flex items-center gap-3">
            <OrganizationSwitcher afterCreateOrganizationUrl="/dashboard/client-portal" />
            <UserButton afterSignOutUrl="/" />
          </div>
        </SignedIn>
      </nav>
    </header>
  );
}
