import assert from "node:assert/strict";
import { test } from "node:test";
import { watchGame } from "../lib/watch-game";

test("the confirmed action updates the room without a second GET or a stale poll overwriting it", async (t) => {
  const page = Object.assign(new EventTarget(), { hidden: false });
  Object.defineProperty(globalThis, "document", { configurable: true, value: page });

  const methods: string[] = [];
  let resolvePoll!: (response: Response) => void;
  const poll = new Promise<Response>((resolve) => {
    resolvePoll = resolve;
  });
  t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    methods.push(init.method!);
    if (init.method === "GET") return poll;
    return Response.json({ ok: true, state: { status: "FINISHED" } });
  });

  const states: string[] = [];
  const watch = watchGame("game", (state) => states.push(state.status), assert.fail);
  t.after(() => {
    watch.close();
    Reflect.deleteProperty(globalThis, "document");
  });
  await watch.command({ action: "finish" });
  resolvePoll(Response.json({ status: "QUESTION" }));
  await new Promise<void>((resolve) => setImmediate(resolve));
  page.dispatchEvent(new Event("visibilitychange"));

  assert.deepEqual(methods, ["GET", "POST"]);
  assert.deepEqual(states, ["FINISHED"]);
});
