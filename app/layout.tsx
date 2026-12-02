import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./energy.css";
import "./dashboard-design.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: "QuizMaster",
  description: "Twórz quizy i ucz się razem.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pl" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
