import { lead, leadChange, leadEnd } from "@/class/server/groups";
import { answer, body, limitAddress, limitKey, limitReading, secret } from "@/class/server/guard";

/** The trainer's side of a class, opened by the trainer's key. */
export const GET = (request: Request) =>
  answer(async () => {
    limitReading(request);
    return lead(secret(request));
  });

export const PATCH = (request: Request) =>
  answer(async () => {
    const key = secret(request);
    await limitAddress(request, "write", 600, 600);
    await limitKey(key, "lead", 120, 600);
    return leadChange(key, await body(request));
  });

/** Deletes the class with everything in it. */
export const DELETE = (request: Request) =>
  answer(async () => {
    const key = secret(request);
    await limitAddress(request, "write", 600, 600);
    await limitKey(key, "lead", 120, 600);
    await leadEnd(key);
  });
