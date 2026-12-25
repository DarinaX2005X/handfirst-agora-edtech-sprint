import { leave, me, myChange } from "@/class/server/groups";
import { answer, body, limitAddress, limitKey, limitReading, secret } from "@/class/server/guard";

/** The side of somebody who has joined, opened by their own key. */
export const GET = (request: Request) =>
  answer(async () => {
    limitReading(request);
    return me(secret(request));
  });

/** A practice to show or to take back, another name, or an emergency gone through together. */
export const PATCH = (request: Request) =>
  answer(async () => {
    const key = secret(request);
    await limitAddress(request, "write", 600, 600);
    await limitKey(key, "me", 120, 600);
    return myChange(key, await body(request));
  });

/** Leaves the class and deletes everything of this person. */
export const DELETE = (request: Request) =>
  answer(async () => {
    const key = secret(request);
    await limitAddress(request, "write", 600, 600);
    await limitKey(key, "me", 120, 600);
    await leave(key);
  });
