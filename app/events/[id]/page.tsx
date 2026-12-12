import Logistics from "../../divisions/logistics/Logistics";
export const metadata = { title: "Event details · CICADA" };
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <Logistics eventId={id} />;
}
