import { make } from "@/class/server/groups";
import { answer, body, limitMaking } from "@/class/server/guard";

/** Makes a class or a family. */
export const POST = (request: Request) =>
  answer(async () => {
    await limitMaking(request);
    return make(await body(request));
  });
