import { make, wanted } from "@/class/server/groups";
import { answer, body, limitMaking } from "@/class/server/guard";

/** Makes a class or a family. */
export const POST = (request: Request) =>
  answer(async () => {
    const what = wanted(await body(request));
    await limitMaking(request);
    return make(what);
  });
