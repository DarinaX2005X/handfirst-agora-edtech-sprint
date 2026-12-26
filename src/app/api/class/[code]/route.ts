import { comer, join, look } from "@/class/server/groups";
import { answer, body, guessing, limitJoining, limitLooking } from "@/class/server/guard";

type Context = { params: Promise<{ code: string }> };

/** What the door of a class says to somebody who has its link or its code. */
export const GET = (request: Request, { params }: Context) =>
  answer(async () => {
    const { code } = await params;
    limitLooking(request, code);
    return guessing(request, code, () => look(code));
  });

/** Joins. */
export const POST = (request: Request, { params }: Context) =>
  answer(async () => {
    const who = comer(await body(request));
    const { code } = await params;
    limitJoining(request, code);
    return guessing(request, code, () => join(code, who));
  });
