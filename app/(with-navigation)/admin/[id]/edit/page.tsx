import { AdminRecipeEdit } from "@/components/features/admin/admin-recipe-editor";

export default async function AdminEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminRecipeEdit id={id} />;
}
