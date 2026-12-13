"use client";
import { useEffect, useRef } from "react";
import Image from "next/image";
export function Motion({ count }: { count: number }) {
  const marker = useRef<HTMLDivElement>(null);
  const initialPin = useRef(true);
  useEffect(() => {
    const skip = () => document.documentElement.removeAttribute("data-intro");
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") skip();
    };
    window.addEventListener("keydown", esc);
    const timer = setTimeout(skip, 3550);
    return () => {
      skip();
      clearTimeout(timer);
      window.removeEventListener("keydown", esc);
    };
  }, []);
  useEffect(() => {
    const el = marker.current!;
    const move = () => {
      const p =
        scrollY /
        Math.max(1, document.documentElement.scrollHeight - innerHeight);
      el.style.top = 12 + p * 78 + "vh";
      el.style.opacity = scrollY > 80 ? "1" : "0";
    };
    move();
    window.addEventListener("scroll", move, { passive: true });
    return () => window.removeEventListener("scroll", move);
  }, []);
  useEffect(() => {
    if (
      matchMedia("(prefers-reduced-motion: reduce), (max-width: 960px)")
        .matches ||
      navigator.hardwareConcurrency <= 2
    )
      return;
    let dispose = () => {},
      gone = false;
    // Pinning the division track adds scroll distance above the native anchor.
    const anchor = new AbortController();
    if (initialPin.current && location.hash === "#explore") {
      for (const event of ["wheel", "pointerdown", "keydown", "touchstart"])
        window.addEventListener(event, () => anchor.abort(), {
          passive: true,
          signal: anchor.signal,
        });
    } else anchor.abort();
    Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([{ gsap }, { ScrollTrigger }]) => {
        if (gone) return;
        gsap.registerPlugin(ScrollTrigger);
        const mm = gsap.matchMedia();
        mm.add(
          "(min-width: 961px) and (prefers-reduced-motion: no-preference)",
          () => {
            const track =
                document.querySelector<HTMLElement>(".divisionTrack")!,
              section = document.querySelector<HTMLElement>("#divisions")!;
            const folded = Array.from(
              track.querySelectorAll("details:not([open])"),
            );
            folded.forEach((d) => d.setAttribute("open", ""));
            section.classList.add("slideMode");
            const travel = () =>
              Math.max(0, track.scrollWidth - section.clientWidth);
            const animation = gsap.to(track, {
              x: () => -travel(),
              ease: "none",
              scrollTrigger: {
                trigger: section,
                start: "top 10%",
                end: () => "+=" + travel(),
                pin: true,
                scrub: 0.28,
                invalidateOnRefresh: true,
              },
            });
            if (initialPin.current) {
              initialPin.current = false;
              requestAnimationFrame(() => {
                if (!anchor.signal.aborted && location.hash === "#explore")
                  document
                    .getElementById("explore")
                    ?.scrollIntoView({ behavior: "instant" });
                anchor.abort();
              });
            }
            const onfocus = (e: FocusEvent) => {
              const item = (e.target as HTMLElement).closest("details");
              if (!item) return;
              const sc = animation.scrollTrigger;
              if (
                sc &&
                e.target instanceof HTMLElement &&
                e.target.matches(":focus-visible")
              )
                window.scrollTo({
                  top:
                    sc.start +
                    Math.min(travel(), item.offsetLeft - track.offsetLeft),
                  behavior: "instant",
                });
            };
            track.addEventListener("focusin", onfocus);
            gsap.to(".wake", {
              yPercent: -25,
              scrollTrigger: {
                trigger: ".hero",
                start: "top top",
                end: "bottom top",
                scrub: true,
              },
            });
            gsap.from("#about .split>*", {
              y: 44,
              opacity: 0,
              stagger: 0.15,
              scrollTrigger: { trigger: "#about", start: "top 83%" },
            });
            gsap.from("#events h2", {
              y: 32,
              opacity: 0,
              scrollTrigger: { trigger: "#events", start: "top 86%" },
            });
            gsap.utils.toArray<HTMLElement>(".countUp").forEach((node) => {
              const value = Number(node.textContent);
              gsap.fromTo(
                node,
                { textContent: 0 },
                {
                  textContent: value,
                  snap: { textContent: 1 },
                  duration: 0.85,
                  scrollTrigger: { trigger: node, start: "top 92%" },
                },
              );
            });
            return () => {
              track.removeEventListener("focusin", onfocus);
              section.classList.remove("slideMode");
              folded.forEach((d) => d.removeAttribute("open"));
            };
          },
        );
        dispose = () => mm.revert();
      },
    );
    return () => {
      gone = true;
      anchor.abort();
      dispose();
    };
  }, [count]);
  return (
    <>
      <div className="opening">
        <div>
          <Image priority src="/mark.svg" alt="" width={92} height={76} />
          <b>CICADA</b>
        </div>
        <button
          onClick={() => document.documentElement.removeAttribute("data-intro")}
        >
          Skip intro ↗
        </button>
      </div>
      <div className="flyMarker" ref={marker} aria-hidden>
        <Image src="/mark.svg" alt="" width={30} height={24} />
      </div>
    </>
  );
}
