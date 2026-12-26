import { Enter } from "@/class/door/Enter";
import { metaOf } from "@/class/meta";
import { Speaks } from "@/words";

export const metadata = metaOf("enter", "vi");

export default function Page() {
  return (
    <Speaks lang="vi">
      <Enter />
    </Speaks>
  );
}
