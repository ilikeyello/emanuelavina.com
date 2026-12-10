import FitName from "@/components/site/FitName";
import ScrambleLink from "@/components/site/ScrambleLink";

export const metadata = {
  title: "Emanuel Avina",
  description: "Apps and websites by Emanuel Avina.",
};

export default function Home() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center overflow-hidden text-center">
      <FitName />
      <nav className="home-links">
        <ScrambleLink href="/projects" delay={1100}>Projects</ScrambleLink>
        <ScrambleLink href="/dashboard/client-portal" delay={1250}>Log in</ScrambleLink>
      </nav>
    </main>
  );
}
