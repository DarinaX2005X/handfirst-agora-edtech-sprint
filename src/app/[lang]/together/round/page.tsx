import { metaOf } from "@/class/meta";
import { Round } from "@/class/together/Round";

export const generateMetadata = metaOf("round");

export default function Page() {
  return <Round />;
}
