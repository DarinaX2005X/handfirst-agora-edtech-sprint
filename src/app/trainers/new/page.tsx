import { Make } from "@/class/make/Make";
import { metaOf } from "@/class/meta";

export const metadata = metaOf("make", "en");

export default function Page() {
  return <Make />;
}
