import type { SocialProvider } from "@/lib/social-auth";

export function ProviderIcon({ provider }: { provider: SocialProvider }) {
  if (provider === "google") {
    return (
      <svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 48 48">
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
        <path fill="#4285F4" d="M47.52 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h13.22c-.59 2.96-2.26 5.48-4.78 7.18l7.73 6C44.69 38.03 47.52 31.89 47.52 24.55Z" />
        <path fill="#FBBC05" d="M10.53 28.59a14.45 14.45 0 0 1 0-9.18l-7.98-6.19a24 24 0 0 0 0 21.56l7.98-6.19Z" />
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.8l-7.73-6A14.6 14.6 0 0 1 24 38.5c-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
      </svg>
    );
  }

  return (
    <svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="12" fill="#0866FF" />
      <path fill="#fff" d="M13.88 23.85v-8.32h2.8l.53-3.47h-3.33V9.81c0-.95.47-1.87 1.96-1.87h1.51V4.99a18.4 18.4 0 0 0-2.68-.24c-2.74 0-4.54 1.66-4.54 4.67v2.64H7.08v3.47h3.05v8.32a12.3 12.3 0 0 0 3.75 0Z" />
    </svg>
  );
}
