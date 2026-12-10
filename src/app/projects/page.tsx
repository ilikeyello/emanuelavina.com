import Image from "next/image";
import MarketingNav from "@/components/site/MarketingNav";
import Footer from "@/components/site/Footer";
import ScrambleLink from "@/components/site/ScrambleLink";

export const metadata = {
  title: "Projects | Emanuel Avina",
  description: "Apps and websites made by Emanuel Avina.",
};

const screens = [
  { src: "/img/cne/home.jpg", caption: "A verse every day" },
  { src: "/img/cne/bible.jpg", caption: "The Bible in English and Spanish" },
  { src: "/img/cne/live.jpg", caption: "Sunday service, live" },
  { src: "/img/cne/sermons.jpg", caption: "Every past sermon" },
];

export default function ProjectsPage() {
  return (
    <div className="flex min-h-svh flex-col">
      <MarketingNav />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-10 sm:px-8 sm:pt-16">
        <h1 className="sr-only">Projects</h1>
        <article>
          <h2 className="project-title">Centro de Nueva Esperanza</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
            <p className="max-w-xl text-lg leading-relaxed">
              The app for my congregation, on iPhone and the web. Members read the Bible in English or Spanish, watch Sunday service live and catch up on past sermons. The church runs it all from the client portal on this site.
            </p>
            <div className="flex gap-8">
              <ScrambleLink href="https://apps.apple.com/us/app/centro-de-nueva-esperanza/id6782461201" external delay={400}>App Store</ScrambleLink>
              <ScrambleLink href="https://cnechurch.vercel.app/" external delay={550}>Web app</ScrambleLink>
            </div>
          </div>
          <ul className="mt-12 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
            {screens.map((screen, i) => (
              <li key={screen.src} className="screen" style={{ animationDelay: `${0.2 + i * 0.1}s` }}>
                <div className="screen-frame">
                  <Image src={screen.src} alt={screen.caption} width={660} height={1434} sizes="(min-width: 768px) 270px, 45vw" />
                </div>
                <p className="mt-3 text-sm">{screen.caption}</p>
              </li>
            ))}
          </ul>
        </article>

        <blockquote className="verse">
          <p>“Let your light so shine before men, that they may see your good works, and glorify your Father which is in heaven.”</p>
          <footer className="mt-3 text-sm">Matthew 5:16</footer>
        </blockquote>
      </main>
      <Footer />
    </div>
  );
}
