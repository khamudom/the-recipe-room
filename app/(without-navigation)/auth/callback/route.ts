import { createClient } from "@/lib/auth-helpers";

// Keep redirect destinations fixed and relative to the requesting origin.
// Never redirect to a provider-supplied URL or expose its error details.
function redirectTo(path: "/" | "/auth/signin?error=oauth") {
  return new Response(null, {
    status: 303,
    headers: {
      Location: path,
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const code = params.get("code");

  if (
    code &&
    !params.has("error") &&
    !params.has("error_code") &&
    !params.has("error_description")
  ) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);

      if (!error && data.session) {
        return redirectTo("/");
      }
    } catch {
      // A failed or expired exchange must return to a retryable sign-in form.
    }
  }

  return redirectTo("/auth/signin?error=oauth");
}
