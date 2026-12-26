import { metaOf } from "@/class/meta";
import { Trainers } from "@/class/sell/Trainers";

export const generateMetadata = metaOf("sell");

export default function Page() {
  return <Trainers />;
}
