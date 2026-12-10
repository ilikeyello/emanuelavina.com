import MarketingNav from "@/components/site/MarketingNav";
import Footer from "@/components/site/Footer";
import { ContactForm } from "@/components/site/ContactForm";

export const metadata = {
  title: "Say hello | Emanuel Avina",
  description: "Send Emanuel Avina a message.",
};

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className="flex-1 px-3 py-10 sm:py-16">
        <div className="panel mx-auto max-w-3xl px-6 py-10 sm:px-12 sm:py-12">
          <h1 className="page-title">Say hello</h1>
          <p className="mt-4 max-w-xl text-lg text-[color:var(--muted-foreground)]">
            Ask about something I’ve made, share an idea, or just introduce yourself.
          </p>
          <div className="mt-9">
            <ContactForm />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
