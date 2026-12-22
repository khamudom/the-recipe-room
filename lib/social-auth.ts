import type { SupabaseClient } from "@supabase/supabase-js";

export const SOCIAL_PROVIDERS = [
  { id: "google", label: "Google" },
  { id: "facebook", label: "Facebook" },
] as const;

export type SocialProvider = (typeof SOCIAL_PROVIDERS)[number]["id"];

export const OAUTH_CALLBACK_ERROR =
  "We couldn't complete your sign-in. Please try again or sign in with email.";

export async function getSocialAuthUrl(
  auth: Pick<SupabaseClient["auth"], "signInWithOAuth">,
  provider: SocialProvider,
  origin: string
): Promise<string> {
  const { data, error } = await auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: new URL("/auth/callback", origin).href,
      skipBrowserRedirect: true,
    },
  });

  if (error) throw error;
  if (!data?.url) throw new Error("Missing OAuth authorization URL");
  return data.url;
}
