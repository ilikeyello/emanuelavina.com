import Link from "next/link";
import MarketingNav from "@/components/site/MarketingNav";
import Footer from "@/components/site/Footer";
import LitText from "@/components/site/LitText";

export const metadata = {
  title: "My story | Emanuel Avina",
  description: "How growing up in my dad’s church in Yuma, Colorado shapes what I build.",
};

const story = [
  "I grew up in my dad’s church in Yuma, Colorado. Sundays meant stacking chairs, running sound, and seeing how small acts of service made ministry possible.",
  "That is still how I build: practical, calm and dependable. I want the technology to get out of the way so people can pay attention to what matters.",
  "I work in English and Spanish, because the people I build for live in both.",
];

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className="flex-1 px-3 py-10 sm:py-16">
        <div className="panel mx-auto max-w-3xl px-6 py-10 sm:px-14 sm:py-14">
          <h1 className="page-title">My story</h1>
          <div className="mt-10 space-y-8">
            {story.map((paragraph) => (
              <LitText key={paragraph} text={paragraph} className="text-2xl font-semibold leading-snug sm:text-3xl" />
            ))}
          </div>
          <div className="mt-12 flex flex-wrap gap-3">
            <Link href="/projects" className="panel btn">See my projects</Link>
            <Link href="/contact" className="btn btn-solid">Say hello</Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
