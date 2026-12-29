import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Nunito } from "next/font/google";
import { NoZoomGuard } from "@/components/no-zoom-guard";
import { BackgroundMusic } from "@/components/background-music";
import { MotionPreferenceSync } from "@/components/motion-preference-sync";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-be-vietnam-pro",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "700", "800"],
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin", "vietnamese"],
  weight: ["600", "700", "800", "900"],
});

export const metadata: Metadata = {
  title: "Ken Tập Nói Tiếng Việt",
  description: "Website học nói tiếng Việt đơn giản cho trẻ nhỏ.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icons/icon-192.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/icons/icon-192.svg", type: "image/svg+xml" }],
  },
  applicationName: "Ken Tập Nói",
  appleWebApp: {
    capable: true,
    title: "Ken Tập Nói",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#8BD1FF",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${beVietnamPro.variable} ${nunito.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <NoZoomGuard />
        <BackgroundMusic />
        <MotionPreferenceSync />
        {children}
      </body>
    </html>
  );
}
