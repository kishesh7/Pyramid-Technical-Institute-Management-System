import type { Metadata } from "next";
import { Suspense } from "react";
import GlobalTopProgressBar from "@/components/GlobalTopProgressBar";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pyramid Technical Institute | Itahari, Sunsari",
  description: "Pyramid Technical Institute empowers youth with technical and vocational training.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&family=Lora:ital,wght@0,400;0,600;0,700;1,400&family=Sofia+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <Suspense
          fallback={
            <div
              className="global-navigation-progress"
              data-state="loading"
              aria-hidden="true"
            >
              <span className="global-navigation-progress__bar" />
            </div>
          }
        >
          <GlobalTopProgressBar />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
