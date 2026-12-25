import { leave, me, myChange } from "@/class/server/groups";
import { answer, body, limit, limitReading, secret } from "@/class/server/guard";

/** The side of somebody who has joined, opened by their own key. */
export const GET = (request: Request) =>
  answer(async () => {
    limitReading(request);
    return me(secret(request));
  });

/** A practice to show or to take back, another name, or an emergency gone through together. */
export const PATCH = (request: Request) =>
  answer(async () => {
    await limit(request, "me", 240, 600);
    return myChange(secret(request), await body(request));
  });

/** Leaves the class and deletes everything of this person. */
export const DELETE = (request: Request) =>
  answer(async () => {
    await limit(request, "me", 240, 600);
    await leave(secret(request));
  });
