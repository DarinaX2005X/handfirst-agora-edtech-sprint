import { Lead } from "@/class/lead/Lead";
import { metaOf } from "@/class/meta";

export const generateMetadata = metaOf("lead");

export default function Page() {
  return <Lead />;
}
