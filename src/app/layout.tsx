import type { Metadata } from "next";
import { Space_Grotesk, JetBrains_Mono } from "next/font/google";
import { SceneCanvas } from "@/components/canvas/SceneCanvas";
import { SmoothScroll } from "@/components/dom/SmoothScroll";
import { Preloader } from "@/components/dom/Preloader";
import { MagneticCursor } from "@/components/dom/MagneticCursor";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Wafi Annafis — Systems, Web3 & Full-Stack Engineer",
  description:
    "Personal portfolio of Wafi Annafis (@wafi-here) — systems, Web3, and full-stack software engineer.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <div className="noise-overlay" aria-hidden="true" />
        <Preloader />
        <MagneticCursor />
        <SmoothScroll>
          <SceneCanvas>{children}</SceneCanvas>
        </SmoothScroll>
      </body>
    </html>
  );
}