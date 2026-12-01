import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Loagma Hiring Admin — Job Applications System",
  description:
    "Back-office job applications admin workspace for reviewing candidates, managing job-specific pipelines, notes, tags, and hiring audit trails.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
