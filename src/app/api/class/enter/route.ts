import { enter, ticketFor } from "@/class/server/groups";
import { answer, body, limitKey } from "@/class/server/guard";

/** A new device with a link that was made for it. Without a key it only asks whose place it is. */
export const POST = (request: Request) =>
  answer(async () => {
    const input = await body(request);
    limitKey(String(input.with), "enter");
    return input.key === undefined ? ticketFor(input) : enter(input);
  });
