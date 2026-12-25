import { join, look } from "@/class/server/groups";
import { answer, body, guessing, limit, limitReading } from "@/class/server/guard";

type Context = { params: Promise<{ code: string }> };

/** What the door of a class says to somebody who has its link or its code. */
export const GET = (request: Request, { params }: Context) =>
  answer(async () => {
    limitReading(request);
    return guessing(request, async () => look((await params).code));
  });

/** Joins. */
export const POST = (request: Request, { params }: Context) =>
  answer(async () => {
    await limit(request, "join", 150, 600);
    const input = await body(request);
    return guessing(request, async () => join((await params).code, input));
  });
