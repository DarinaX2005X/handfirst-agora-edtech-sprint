import { lead, leadChange, leadEnd } from "@/class/server/groups";
import { answer, body, limit, limitReading, secret } from "@/class/server/guard";

/** The trainer's side of a class, opened by the trainer's key. */
export const GET = (request: Request) =>
  answer(async () => {
    limitReading(request);
    return lead(secret(request));
  });

export const PATCH = (request: Request) =>
  answer(async () => {
    await limit(request, "lead", 120, 600);
    return leadChange(secret(request), await body(request));
  });

/** Deletes the class with everything in it. */
export const DELETE = (request: Request) =>
  answer(async () => {
    await limit(request, "lead", 120, 600);
    await leadEnd(secret(request));
  });
