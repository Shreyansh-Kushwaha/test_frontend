import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";
import { RouteLoading } from "@/components/layout/route-loading";
import { HotToaster } from "@/components/ui/toaster";
import { ProtectionProvider } from "@/components/providers/protection-provider";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "SuperSheldon - Pre Sales",
  description: "CRM frontend built with Next.js and ShadCN UI",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${montserrat.className} ${montserrat.variable} antialiased`}
      >
        {/* <ProtectionProvider> */}
          <RouteLoading />
          {children}
          <HotToaster />
        {/* </ProtectionProvider> */}
      </body>
    </html>
  );
}
