import { Door } from "@/class/door/Door";
import { metaOf } from "@/class/meta";

export const metadata = metaOf("door", "en");

export default function Page() {
  return <Door />;
}
