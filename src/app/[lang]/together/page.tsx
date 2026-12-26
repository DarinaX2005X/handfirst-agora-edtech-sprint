import { metaOf } from "@/class/meta";
import { Together } from "@/class/together/Together";

export const generateMetadata = metaOf("together");

export default function Page() {
  return <Together />;
}
