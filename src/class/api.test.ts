import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api, No } from "./api";

const said = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const answers = (...all: (Response | Error)[]) => {
  const sent = vi.fn(async () => {
    const next = all.shift()!;
    if (next instanceof Error) throw next;
    return next;
  });
  vi.stubGlobal("fetch", sent);
  return sent;
};
const why = async (work: Promise<unknown>) => {
  const end = work.then(() => "taken", (e: unknown) => (e instanceof No ? e.why : Promise.reject(e)));
  await vi.runAllTimersAsync();
  return end;
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("navigator", { onLine: true });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("asks once more by itself when an answer did not come, and only once", async () => {
  let sent = answers(said(503, { why: "busy" }), said(200, { name: "Tuesday" }));
  expect(await why(api.lead("pass"))).toBe("taken");
  expect(sent).toHaveBeenCalledTimes(2);
  sent = answers(new Error("timeout"), new Error("timeout"));
  expect(await why(api.lead("pass"))).toBe("busy");
  expect(sent).toHaveBeenCalledTimes(2);
});

it("does not ask again where that would change nothing", async () => {
  for (const [status, reason] of [[404, "nothing"], [409, "full"], [429, "often"], [503, "spent"], [503, "nowhere"]] as const) {
    const sent = answers(said(status, { why: reason }));
    expect(await why(api.lead("pass"))).toBe(reason);
    expect(sent).toHaveBeenCalledTimes(1);
  }
});
