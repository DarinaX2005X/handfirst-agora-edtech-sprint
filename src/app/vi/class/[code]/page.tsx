import { Door } from "@/class/door/Door";
import { metaOf } from "@/class/meta";
import { Speaks } from "@/words";

export const metadata = metaOf("door", "vi");

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return (
    <Speaks lang="vi">
      <Door code={code} />
    </Speaks>
  );
}
