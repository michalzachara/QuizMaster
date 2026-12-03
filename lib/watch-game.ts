import { api } from "./client";

/** Vercel serves independent requests. The database holds the authoritative room state. */
export function watchGame<T extends { status: string }>(
  id: string,
  receive: (state: T) => void,
  onError: (message: string) => void,
) {
  let closed = false;
  let finished = false;
  let sending = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: AbortController | undefined;

  function schedule(delay = 1250) {
    clearTimeout(timer);
    if (!closed && !finished && !sending && !document.hidden) timer = setTimeout(refresh, delay);
  }

  function accept(state: T) {
    finished = state.status === "FINISHED";
    receive(state);
  }

  async function refresh() {
    clearTimeout(timer);
    pending?.abort();
    if (closed || finished || sending || document.hidden) return;
    const controller = new AbortController();
    pending = controller;
    let delay;
    try {
      const state = await api<T>(
        `games/${id}`,
        "GET",
        undefined,
        AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]),
      );
      if (controller.signal.aborted) return;
      accept(state);
    } catch (error) {
      if (controller.signal.aborted) return;
      delay = 5000;
      onError((error as Error).message);
    } finally {
      if (!controller.signal.aborted) schedule(delay);
    }
  }

  function visibilityChanged() {
    clearTimeout(timer);
    if (!document.hidden && !finished) void refresh();
  }
  document.addEventListener("visibilitychange", visibilityChanged);
  void refresh();
  return {
    async command(body: object) {
      if (closed || sending) return;
      sending = true;
      clearTimeout(timer);
      pending?.abort();
      let nextPollDelay: number | undefined;
      try {
        const { state } = await api<{ state?: T }>(`games/${id}`, "POST", body);
        if (closed) return;
        // A tab can outlive a deployment and reach a server with the older response.
        if (state) accept(state);
        else nextPollDelay = 0;
      } finally {
        sending = false;
        schedule(nextPollDelay);
      }
    },
    close() {
      closed = true;
      clearTimeout(timer);
      pending?.abort();
      document.removeEventListener("visibilitychange", visibilityChanged);
    },
  };
}
