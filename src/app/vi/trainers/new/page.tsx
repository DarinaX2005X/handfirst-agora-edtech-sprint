import { Make } from "@/class/make/Make";
import { metaOf } from "@/class/meta";
import { Speaks } from "@/words";

export const metadata = metaOf("make", "vi");

export default function Page() {
  return (
    <Speaks lang="vi">
      <Make />
    </Speaks>
  );
}
