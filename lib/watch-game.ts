import { api } from "./client";

/** Vercel serves independent requests. The database holds the authoritative room state. */
export function watchGame<T extends { status: string }>(
  id: string,
  receive: (state: T) => void,
  onError: (message: string) => void,
) {
  let closed = false;
  let finished = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: AbortController | undefined;

  async function refresh() {
    clearTimeout(timer);
    pending?.abort();
    if (closed) return;
    const controller = new AbortController();
    pending = controller;
    let delay = 2000;
    try {
      const state = await api<T>(
        `games/${id}`,
        "GET",
        undefined,
        AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]),
      );
      if (controller.signal.aborted) return;
      finished = state.status === "FINISHED";
      receive(state);
    } catch (error) {
      if (controller.signal.aborted) return;
      delay = 5000;
      onError((error as Error).message);
    } finally {
      if (!closed && !finished && !controller.signal.aborted && !document.hidden)
        timer = setTimeout(refresh, delay);
    }
  }

  function visibilityChanged() {
    clearTimeout(timer);
    if (!document.hidden && !finished) void refresh();
  }
  document.addEventListener("visibilitychange", visibilityChanged);
  void refresh();
  return {
    refresh,
    close() {
      closed = true;
      clearTimeout(timer);
      pending?.abort();
      document.removeEventListener("visibilitychange", visibilityChanged);
    },
  };
}
