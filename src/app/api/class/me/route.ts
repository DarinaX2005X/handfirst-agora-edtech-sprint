import { leave, me, myChange } from "@/class/server/groups";
import { answer, body, limitKey, secret } from "@/class/server/guard";

/** The side of somebody who has joined, opened by the key of an own device. */
export const GET = (request: Request) =>
  answer(async () => {
    const pass = secret(request);
    limitKey(pass, "read");
    return me(pass);
  });

/** A practice to show or to take back, another name, or an emergency gone through together. */
export const PATCH = (request: Request) =>
  answer(async () => {
    const pass = secret(request);
    limitKey(pass, "write");
    return myChange(pass, await body(request));
  });

/** Leaves the class and deletes everything of this person. */
export const DELETE = (request: Request) =>
  answer(async () => {
    const pass = secret(request);
    limitKey(pass, "end");
    await leave(pass);
  });
