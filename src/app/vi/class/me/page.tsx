import { Door } from "@/class/door/Door";
import { metaOf } from "@/class/meta";
import { Speaks } from "@/words";

export const metadata = metaOf("door", "vi");

export default function Page() {
  return (
    <Speaks lang="vi">
      <Door />
    </Speaks>
  );
}
