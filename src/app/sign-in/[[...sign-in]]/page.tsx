import { SignIn } from "@clerk/nextjs";
import MarketingNav from "@/components/site/MarketingNav";
import Footer from "@/components/site/Footer";

export default function Page() {
  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className="flex flex-1 flex-col items-center gap-6 px-4 py-14">
        <h1 className="page-title">Client portal</h1>
        <SignIn />
      </main>
      <Footer />
    </div>
  );
}
