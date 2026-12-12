import { useState, useEffect, useCallback, useRef } from "react";
import { request, watch } from "./club";

export function useUnread(uid?: string) {
  const [counts, set] = useState<Record<string, number>>({});
  const turn = useRef(0),
    paused = useRef(false),
    inFlight = useRef<Promise<unknown> | null>(null);
  const refresh = useCallback(async () => {
    if (!uid || document.hidden || paused.current) return;
    const token = ++turn.current;
    try {
      const pending = request({ action: "chatState" });
      inFlight.current = pending;
      const result = await pending;
      if (token === turn.current) set(result.counts || {});
    } catch {
      /* Retain last known counts while reconnecting. */
    }
  }, [uid]);
  const read = useCallback(async (key: string) => {
    const { room } = await request({ action: "chatRead", key });
    turn.current++;
    set((prev) => ({ ...prev, [room]: 0 }));
  }, []);
  useEffect(() => {
    if (!uid) return;
    let delay: ReturnType<typeof setTimeout>;
    function update() {
      clearTimeout(delay);
      delay = setTimeout(refresh, 500);
    }
    update();
    const invalidate = () => {
      turn.current++;
    };
    const stop = watch("chat_messages", update);
    const fallback = setInterval(refresh, 90000);
    document.addEventListener("visibilitychange", update);
    return () => {
      stop();
      clearInterval(fallback);
      clearTimeout(delay);
      invalidate();
      document.removeEventListener("visibilitychange", update);
    };
  }, [uid, refresh]);
  return {
    async pause() {
      paused.current = true;
      turn.current++;
      if (inFlight.current)
        await Promise.race([
          inFlight.current.catch(() => {}),
          new Promise((resolve) => setTimeout(resolve, 800)),
        ]);
    },
    resume() {
      paused.current = false;
      void refresh();
    },
    counts,
    total: Object.values(counts).reduce((n, v) => n + v, 0),
    read,
  };
}
