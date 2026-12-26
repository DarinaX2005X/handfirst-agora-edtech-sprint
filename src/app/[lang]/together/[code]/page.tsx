import { Door } from "@/class/door/Door";
import { metaOf } from "@/class/meta";

export const generateMetadata = metaOf("group");

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <Door code={code} />;
}
