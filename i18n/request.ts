import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import {
  isAppLocale,
  localeCookie,
  preferredLocale,
} from "@/i18n/config";

export default getRequestConfig(async () => {
  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()]);
  const savedLocale = cookieStore.get(localeCookie)?.value;
  const locale = isAppLocale(savedLocale)
    ? savedLocale
    : preferredLocale(requestHeaders.get("accept-language"));

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});
