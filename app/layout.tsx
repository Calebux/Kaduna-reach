import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Kaduna Reach | Gospel Intelligence Platform",
  description:
    "Analyze TikTok trends in any city and get AI-powered Gospel outreach strategies",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0, background: "#0a0a0f" }}>
        {children}
      </body>
    </html>
  );
}
