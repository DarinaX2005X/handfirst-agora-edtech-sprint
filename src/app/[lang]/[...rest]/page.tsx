import { notFound } from "next/navigation";

/** Every address that leads nowhere, so that also this answer comes in the language of the address. */
export default function Page() {
  notFound();
}
