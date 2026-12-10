import Link from "next/link";
import { SignIn } from "@clerk/nextjs";

export const metadata = { title: "Log in | Emanuel Avina" };

export default function Page() {
  return (
    <main className="auth-page">
      <Link href="/" className="wordmark">Emanuel Avina</Link>
      <h1 className="page-title">Client portal</h1>
      <SignIn />
    </main>
  );
}
