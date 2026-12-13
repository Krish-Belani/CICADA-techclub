"use client";

import { useEffect, useRef, ViewTransition } from "react";
import { usePathname } from "next/navigation";

const controls =
  ":is(a.btn,button.btn,button.login):not(:disabled,[aria-disabled=true])";

function magneticButtons() {
  const media = matchMedia(
    "(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)",
  );
  let active: HTMLElement | null = null,
    frame = 0,
    pointer: PointerEvent;
  function release() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (!active) return;
    delete active.dataset.magnetic;
    active.style.removeProperty("translate");
    active.style.removeProperty("--magnet-x");
    active.style.removeProperty("--magnet-y");
    active = null;
  }

  function attract() {
    frame = 0;
    const { clientX: x, clientY: y, target } = pointer;
    if (!(target instanceof Element) || !target.isConnected) return release();
    const direct = target.closest<HTMLElement>(controls);
    const scope = target.closest("dialog") || document;
    let nearest: HTMLElement | null = null,
      distance = 26,
      dx = 0,
      dy = 0;
    // Measure the resting box so the moving button never chases its own position.
    for (const el of direct
      ? [direct]
      : scope.querySelectorAll<HTMLElement>(controls)) {
      const rect = el.getBoundingClientRect();
      if (
        !rect.width ||
        !rect.height ||
        x < rect.left - 40 ||
        x > rect.right + 40 ||
        y < rect.top - 40 ||
        y > rect.bottom + 40
      )
        continue;
      const shift = getComputedStyle(el).translate.split(" ").map(parseFloat);
      const u = x - rect.left + (shift[0] || 0) - rect.width / 2;
      const v = y - rect.top + (shift[1] || 0) - rect.height / 2;
      const gap = Math.hypot(
        Math.max(0, Math.abs(u) - rect.width / 2),
        Math.max(0, Math.abs(v) - rect.height / 2),
      );
      if (gap >= distance) continue;
      if (
        !direct &&
        !el.contains(
          document.elementFromPoint(
            rect.left + rect.width / 2,
            rect.top + rect.height / 2,
          ),
        )
      )
        continue;
      nearest = el;
      distance = gap;
      dx = (2 * u) / rect.width;
      dy = (2 * v) / rect.height;
    }
    if (active !== nearest) {
      release();
      if (nearest) nearest.dataset.magnetic = "";
    }
    if (!nearest) return;
    active = nearest;
    const pull = 1 - distance / 26;
    const clamp = (v: number) => Math.max(-1, Math.min(1, v));
    active.style.translate =
      clamp(dx) * 10 * pull + "px " + clamp(dy) * 6 * pull + "px";
    active.style.setProperty("--magnet-x", 50 + clamp(dx) * 50 + "%");
    active.style.setProperty("--magnet-y", 50 + clamp(dy) * 50 + "%");
  }
  function move(e: PointerEvent) {
    if (!media.matches || e.pointerType !== "mouse" || e.buttons)
      return release();
    pointer = e;
    if (!frame) frame = requestAnimationFrame(attract);
  }
  const events = new AbortController();
  const options = { signal: events.signal };
  document.addEventListener("pointermove", move, options);
  document.addEventListener("pointerleave", release, options);
  document.addEventListener("pointercancel", release, options);
  document.addEventListener("click", release, options);
  document.addEventListener("scroll", release, { ...options, capture: true });
  document.addEventListener("keydown", release, options);
  window.addEventListener("blur", release, options);
  window.addEventListener("resize", release, options);
  media.addEventListener("change", release, options);
  return () => {
    events.abort();
    release();
  };
}
export default function NavigationEffects() {
  const pathname = usePathname();
  const last = useRef(pathname);
  const fallback = useRef<HTMLDivElement>(null);
  useEffect(magneticButtons, [pathname]);
  useEffect(() => {
    if (pathname === last.current) return;
    last.current = pathname;
    if (
      !document.startViewTransition &&
      matchMedia("(prefers-reduced-motion:no-preference)").matches
    ) {
      const animation = fallback.current?.animate(
        [
          { opacity: 1, clipPath: "inset(0)" },
          { opacity: 0, clipPath: "inset(50% 0)" },
        ],
        { duration: 390, easing: "cubic-bezier(.22,.7,.25,1)" },
      );
      return () => animation?.cancel();
    }
  }, [pathname]);
  // Only path changes pair the two emblems. Form edits and in-page tabs stay still.
  return (
    <>
      <ViewTransition
        key={pathname}
        name="cicada-mark"
        default="none"
        share="passage"
      >
        <div aria-hidden className="passageMark" />
      </ViewTransition>
      <div className="passageFallback" ref={fallback} aria-hidden />
    </>
  );
}
