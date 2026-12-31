import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Bodoni_Moda, Dela_Gothic_One, IM_Fell_DW_Pica, Outfit, Schibsted_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import { FeedbackProvider } from "@/components/feedback";
import { Nav } from "@/components/nav";
import "./globals.css";

const ui = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-ui" });
// One typeface per Style.
const street = Dela_Gothic_One({ subsets: ["latin"], weight: "400", variable: "--font-streetwear", preload: false });
const clean = Outfit({ subsets: ["latin"], weight: "300", variable: "--font-clean-fit", preload: false });
const sporty = Barlow_Condensed({ subsets: ["latin"], weight: "800", style: "italic", variable: "--font-sporty", preload: false });
const money = Bodoni_Moda({ subsets: ["latin"], weight: "500", style: "italic", variable: "--font-old-money", preload: false });
const academia = IM_Fell_DW_Pica({ subsets: ["latin"], weight: "400", variable: "--font-academia", preload: false });

export const metadata: Metadata = {
  title: { default: "Digital wardrobe", template: "%s · Digital wardrobe" },
  description: "Everything I own, on one rail, with outfits to wear and pieces to look for.",
  appleWebApp: { capable: true, title: "Wardrobe", statusBarStyle: "default" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#f4f4f0" };

export default function Layout({ children }: { children: ReactNode }) {
  const fonts = [ui, street, clean, sporty, money, academia].map((font) => font.variable).join(" ");
  return (
    <html lang="en" className={fonts}>
      <body>
        <FeedbackProvider>
          <Nav />
          <main>{children}</main>
        </FeedbackProvider>
      </body>
    </html>
  );
}
import "@/components/daily.css";
