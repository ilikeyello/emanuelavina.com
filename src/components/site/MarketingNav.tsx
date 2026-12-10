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
      <nav className="flex flex-wrap items-center gap-x-6 gap-y-1 sm:gap-x-8">
        <ScrambleLink href="/projects">Projects</ScrambleLink>
        <ScrambleLink href="/contact">Contact</ScrambleLink>
        {!inPortal && <ScrambleLink href="/dashboard/client-portal">Log in</ScrambleLink>}
      </nav>
      {/* On phones the church switcher gets its own row so the header never
          grows wider than the screen (which would make the phone zoom out). */}
      <SignedIn>
        <div className="flex w-full min-w-0 items-center justify-between gap-3 md:w-auto">
          <div className="min-w-0 overflow-hidden">
            <OrganizationSwitcher
              afterCreateOrganizationUrl="/dashboard/client-portal"
              appearance={{ elements: { rootBox: "max-w-full", organizationSwitcherTrigger: "max-w-full" } }}
            />
          </div>
          <UserButton afterSignOutUrl="/" />
        </div>
      </SignedIn>
    </header>
  );
}
