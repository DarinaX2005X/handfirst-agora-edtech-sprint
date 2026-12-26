import { forgetDevice, newTicket } from "@/class/server/groups";
import { answer, limitKey, secret } from "@/class/server/guard";

/** A link that lets one more device of the same person in, once and within ten minutes. */
export const POST = (request: Request) =>
  answer(async () => {
    const pass = secret(request);
    limitKey(pass, "device");
    return newTicket(pass);
  });

/** The key of this device opens nothing any more. */
export const DELETE = (request: Request) =>
  answer(async () => {
    const pass = secret(request);
    limitKey(pass, "end");
    await forgetDevice(pass);
  });
