import type React from "react";
import type { Metadata } from "next";
import localFont from "next/font/local";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { ChefProvider } from "@/components/features/ai-chef/chef-context";
import "./globals.css";
import { AuthProvider } from "../lib/auth-context";
import { ExposeSupabase } from "@/components/dev/ExposeSupabase";
import { ReactQueryProvider } from "@/components/providers/ReactQueryProvider";
import { LumenProvider } from "@/components/providers/LumenProvider";
import { BookNavigation } from "@/components/features/cookbook/chapter";
import { PageTransition } from "@/components/ui/page-transition/page-transition";
import { ServiceWorkerUpdateHandler } from "@/components/ui/service-worker-update-handler/service-worker-update-handler";
import { LazyAIChefWidget } from "@/components/features/ai-chef/lazy-ai-chef-widget";
import { OverlayScrollLock } from "@/components/providers/overlay-scroll-lock";

const playfair = localFont({
  src: "./fonts/playfair-display-latin-wght-normal.woff2",
  weight: "400 900",
  variable: "--font-playfair",
});

const crimson = localFont({
  src: [
    { path: "./fonts/crimson-text-latin-400-normal.woff2", weight: "400" },
    { path: "./fonts/crimson-text-latin-600-normal.woff2", weight: "600" },
    { path: "./fonts/crimson-text-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-crimson",
});

const cormorant = localFont({
  src: [
    {
      path: "./fonts/cormorant-garamond-latin-wght-normal.woff2",
      weight: "300 700",
    },
    {
      path: "./fonts/cormorant-garamond-latin-wght-italic.woff2",
      weight: "300 700",
      style: "italic",
    },
  ],
  variable: "--font-cormorant",
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");

  return {
    title: "The Recipe Room",
    description: t("description"),
    icons: {
      icon: { url: "/icons/recipe-room-32.png", sizes: "32x32", type: "image/png" },
      apple: { url: "/icons/recipe-room-180.png", sizes: "180x180", type: "image/png" },
    },
    manifest: "/manifest.json",
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [locale, messages] = await Promise.all([getLocale(), getMessages()]);

  return (
    <html
      lang={locale}
      className={`${playfair.variable} ${crimson.variable} ${cormorant.variable}`}
    >
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content="only light" />
        <meta name="theme-color" content="#7c021d" />
        <meta
          name="theme-color"
          content="#7c021d"
          media="(prefers-color-scheme: light)"
        />
        <meta
          name="theme-color"
          content="#7c021d"
          media="(prefers-color-scheme: dark)"
        />
      </head>
      <body suppressHydrationWarning={true}>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ReactQueryProvider>
            <LumenProvider>
              <AuthProvider>
                {process.env.NODE_ENV === "development" && <ExposeSupabase />}
                <ChefProvider>
                  <PageTransition>
                    <main>{children}</main>
                  </PageTransition>
                  <OverlayScrollLock />
                  <BookNavigation />
                  <LazyAIChefWidget />
                </ChefProvider>
                <ServiceWorkerUpdateHandler />
              </AuthProvider>
            </LumenProvider>
          </ReactQueryProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
