import { Door } from "@/class/door/Door";
import { metaOf } from "@/class/meta";

export const generateMetadata = metaOf("door");

export default function Page() {
  return <Door />;
}
