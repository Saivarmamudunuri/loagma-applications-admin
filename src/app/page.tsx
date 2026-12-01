import { AdminWorkspace } from "@/components/AdminWorkspace";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ appId?: string }>;
}) {
  const resolved = await searchParams;
  return <AdminWorkspace initialAppId={resolved.appId ?? null} />;
}
