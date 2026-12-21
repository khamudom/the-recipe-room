/** Presentation and route guard; the catalogue RPC independently checks the signed-in identity. */
export function isRecipeAdministrator(user?: { id: string; is_anonymous?: boolean } | null): boolean {
  return !!user && !user.is_anonymous && user.id === process.env.NEXT_PUBLIC_ADMIN_USER_ID;
}
