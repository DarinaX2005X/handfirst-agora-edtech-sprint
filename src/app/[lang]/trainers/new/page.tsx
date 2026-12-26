import { Make } from "@/class/make/Make";
import { metaOf } from "@/class/meta";

export const generateMetadata = metaOf("make");

export default function Page() {
  return <Make />;
}
