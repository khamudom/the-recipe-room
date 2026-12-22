import { OAUTH_CALLBACK_ERROR } from "@/lib/social-auth";
import { SignInContent } from "./signin-content";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const { error } = await searchParams;
  return (
    <SignInContent
      initialError={error === "oauth" ? OAUTH_CALLBACK_ERROR : undefined}
    />
  );
}
