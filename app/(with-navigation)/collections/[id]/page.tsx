import { Organizer } from "@/components/features/cookbook/organizer";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <Organizer section="collections" id={(await params).id} />;
}
