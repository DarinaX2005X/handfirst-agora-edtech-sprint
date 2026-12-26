import { keepLink, lead, leadChange, leadEnd, leadOne } from "@/class/server/groups";
import { answer, body, limitKey, rightCode, secret } from "@/class/server/guard";

/** The trainer's side of a class. `seen` is the version on the page already, `who` asks for one learner. */
export const GET = (request: Request) =>
  answer(async () => {
    const pass = secret(request);
    limitKey(pass, "read");
    const { searchParams } = new URL(request.url);
    const who = searchParams.get("who");
    if (who) return leadOne(pass, who);
    const seen = searchParams.get("seen");
    const view = await lead(pass, seen ? Number(seen) : undefined);
    // The room in which the trainer sits comes in, whatever else is tried from there.
    if ("code" in view) await rightCode(request, view.code);
    return view;
  });

export const PATCH = (request: Request) =>
  answer(async () => {
    const pass = secret(request);
    limitKey(pass, "write");
    return leadChange(pass, await body(request));
  });

/** A link for the trainer to keep. */
export const POST = (request: Request) =>
  answer(async () => {
    const pass = secret(request);
    limitKey(pass, "device");
    return keepLink(pass);
  });

/** Deletes the class with everything in it. */
export const DELETE = (request: Request) =>
  answer(async () => {
    const pass = secret(request);
    limitKey(pass, "end");
    await leadEnd(pass);
  });
