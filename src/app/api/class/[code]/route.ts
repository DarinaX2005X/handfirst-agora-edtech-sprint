import { join, look } from "@/class/server/groups";
import { answer, body, guessing, limitAddress, limitReading } from "@/class/server/guard";

type Context = { params: Promise<{ code: string }> };

/** What the door of a class says to somebody who has its link or its code. */
export const GET = (request: Request, { params }: Context) =>
  answer(async () => {
    limitReading(request);
    const { code } = await params;
    return guessing(request, code, () => look(code));
  });

/** Joins. */
export const POST = (request: Request, { params }: Context) =>
  answer(async () => {
    await limitAddress(request, "join", 200, 600);
    const input = await body(request);
    const { code } = await params;
    return guessing(request, code, () => join(code, input));
  });
