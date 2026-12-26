import { Lead } from "@/class/lead/Lead";
import { metaOf } from "@/class/meta";

export const metadata = metaOf("lead", "en");

export default function Page() {
  return <Lead />;
}
