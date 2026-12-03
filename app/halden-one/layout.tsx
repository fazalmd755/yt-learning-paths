import type { Metadata } from "next";
import { Space_Grotesk, Inter } from "next/font/google";
import "./halden.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-halden-display",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-halden-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "HALDEN ONE — Sound Beyond Silence",
  description:
    "HALDEN ONE Wireless Headphones. Calm, precision-crafted over-ear acoustics engineered for studio-quiet immersion.",
};

export default function HaldenLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className={`halden-experience ${spaceGrotesk.variable} ${inter.variable}`}
    >
      {children}
    </div>
  );
}
