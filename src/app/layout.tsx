import localFont from "next/font/local";
import Script from "next/script";
import "./globals.css";
import ClientLayout from "./client-layout";

export { metadata } from "./layout-metadata";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});

const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-intro="plain" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased bg-back_ground dark:bg-darkback_ground color-fore_ground dark:color-darkfore_ground overflow-x-hidden`}
      >
        <Script id="plain-intro" strategy="beforeInteractive">{`
          try {
            if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
              document.documentElement.removeAttribute("data-intro");
            }
          } catch (e) {}
        `}</Script>
        <ClientLayout>{children}</ClientLayout>
      </body>
    </html>
  );
}
