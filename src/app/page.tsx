import ScrambleLink from "@/components/site/ScrambleLink";

export const metadata = {
  title: "Emanuel Avina",
  description: "Apps and websites by Emanuel Avina.",
};

const words = ["Emanuel", "Avina"];

export default function Home() {
  let n = 0;
  return (
    <main className="flex min-h-svh flex-col items-center justify-center px-4 text-center">
      <h1 className="name" aria-label="Emanuel Avina">
        {words.map((word) => (
          <span key={word} className="name-word" aria-hidden>
            {word.split("").map((letter, i) => (
              <span key={i} className="name-letter" style={{ animationDelay: `${0.25 + n++ * 0.055}s` }}>
                {letter}
              </span>
            ))}
          </span>
        ))}
      </h1>
      <nav className="home-links">
        <ScrambleLink href="/projects" delay={1100}>Projects</ScrambleLink>
        <ScrambleLink href="/dashboard/client-portal" delay={1250}>Log in</ScrambleLink>
      </nav>
    </main>
  );
}
