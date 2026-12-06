import type { Metadata } from "next";
import { Suspense } from "react";
import TabNavigationSpinner from "@/components/TabNavigationSpinner";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pyramid Technical Institute | Itahari, Sunsari",
  description: "Pyramid Technical Institute empowers youth with technical and vocational training.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link
          id="pti-favicon"
          rel="icon"
          type="image/svg+xml"
          href="/pti-favicon.svg"
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&family=Lora:ital,wght@0,400;0,600;0,700;1,400&family=Sofia+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <Suspense fallback={null}>
          <TabNavigationSpinner />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
