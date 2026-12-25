import { make } from "@/class/server/groups";
import { answer, body, limit } from "@/class/server/guard";

/** Makes a class or a family. */
export const POST = (request: Request) =>
  answer(async () => {
    await limit(request, "make", 12, 3600);
    return make(await body(request));
  });
