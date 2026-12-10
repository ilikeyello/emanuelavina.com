import type { Metadata } from "next";
import { Imbue, Geist, Geist_Mono } from "next/font/google";
import { ClerkProvider } from '@clerk/nextjs';
import "./globals.css";
import SwirlField from "@/components/site/SwirlField";

// Tall, thin display serif for the name and headings; Geist for reading.
const imbue = Imbue({
  variable: "--font-imbue",
  subsets: ["latin"],
  axes: ["opsz"],
});

const geist = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Emanuel Avina",
  description: "Apps and websites by Emanuel Avina.",
};

// Clerk's sign-in, account and organization screens, matched to the site.
const clerkAppearance = {
  variables: {
    colorPrimary: "#14131c",
    colorBackground: "#f6f4f0",
    colorText: "#14131c",
    colorTextSecondary: "#4a4958",
    colorInputBackground: "#ffffff",
    colorInputText: "#14131c",
    borderRadius: "1rem",
    fontFamily: "inherit",
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider appearance={clerkAppearance}>
      <html lang="en">
        <body
          className={`${imbue.variable} ${geist.variable} ${geistMono.variable} font-sans antialiased text-[color:var(--foreground)]`}
        >
          <SwirlField />
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
