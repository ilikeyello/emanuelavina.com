import Link from "next/link";
import { SignUp } from "@clerk/nextjs";

export const metadata = { title: "Create account | Emanuel Avina" };

export default function Page() {
  return (
    <main className="auth-page">
      <Link href="/" className="wordmark">Emanuel Avina</Link>
      <h1 className="page-title">Client portal</h1>
      <SignUp />
    </main>
  );
}
