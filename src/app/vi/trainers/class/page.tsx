import { Lead } from "@/class/lead/Lead";
import { metaOf } from "@/class/meta";
import { Speaks } from "@/words";

export const metadata = metaOf("lead", "vi");

export default function Page() {
  return (
    <Speaks lang="vi">
      <Lead />
    </Speaks>
  );
}
