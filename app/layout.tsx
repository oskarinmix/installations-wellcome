import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "sonner";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Wellcomm",
  description: "Intranet de ventas, comisiones, caja y red de Wellcomm",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${geistMono.variable} font-sans text-sm antialiased`}
      >
        <ThemeProvider>{children}</ThemeProvider>
        <Toaster position="bottom-right" toastOptions={{ className: "!bg-popover !text-popover-foreground !border-border !text-[13px]" }} />
      </body>
    </html>
  );
}
