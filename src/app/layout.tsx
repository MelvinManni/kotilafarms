// Root layout: html shell, Kotila fonts and global styles
import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Instrument_Serif, Plus_Jakarta_Sans } from "next/font/google";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SerwistProvider } from "@serwist/turbopack/react";
import { Providers } from "@/app/providers";
import "./globals.css";

// Scan face: titles, labels, numbers, controls
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

// Reading face: helper text, notices, meta lines
const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

// Display face: page titles only
const instrument = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "Kotila Farm",
  description: "Daily records, sales and money for Kotila Farms",
  appleWebApp: { capable: true, title: "Kotila", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} ${plexMono.variable} ${instrument.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {/* Registers the offline service worker (off in development, where it would cache stale code) */}
        <SerwistProvider swUrl="/serwist/sw.js" disable={process.env.NODE_ENV === "development"} cacheOnNavigation reloadOnOnline={false}>
          <Providers>
            <TooltipProvider>{children}</TooltipProvider>
          </Providers>
        </SerwistProvider>
      </body>
    </html>
  );
}
