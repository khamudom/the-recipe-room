export const LEGAL_PAGES = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Service" },
  { href: "/data-deletion", label: "Data Deletion" },
] as const;

export const PRIVACY_CONTACT_EMAIL = "devkham03@gmail.com";
export const DELETION_REQUEST_URL =
  `mailto:${PRIVACY_CONTACT_EMAIL}?subject=${encodeURIComponent("Recipe Room data deletion request")}`;

export function isLegalPage(pathname: string): boolean {
  return LEGAL_PAGES.some(({ href }) => href === pathname);
}
