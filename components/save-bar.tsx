"use client";

import { useEffect, useRef, type ReactNode } from "react";

const smallestKeyboard = 100;

/** Stays at the bottom of the screen while its form scrolls, and above the on-screen keyboard. */
export function SaveBar({ children }: { children: ReactNode }) {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const view = window.visualViewport;
    const element = bar.current;
    if (!view || !element) return;
    let lift = 0;

    // iPhones lay the keyboard over the page without resizing it. After it closes, iOS 26 can keep
    // reporting an offset, so the bar is only lifted while the screen really is shorter.
    const place = () => {
      const keyboard = view.scale === 1 && window.innerHeight - view.height > smallestKeyboard;
      const resting = element.getBoundingClientRect().bottom + lift;
      lift = keyboard ? Math.max(0, Math.round(resting - view.offsetTop - view.height)) : 0;
      element.style.transform = lift > 0 ? `translateY(${-lift}px)` : "";
      element.toggleAttribute("data-keyboard", keyboard);
    };

    place();
    // The form grows when its tags have loaded.
    const form = new ResizeObserver(place);
    if (element.parentElement) form.observe(element.parentElement);
    view.addEventListener("resize", place);
    view.addEventListener("scroll", place);
    window.addEventListener("scroll", place, { passive: true });
    return () => {
      form.disconnect();
      view.removeEventListener("resize", place);
      view.removeEventListener("scroll", place);
      window.removeEventListener("scroll", place);
    };
  }, []);

  return (
    <div
      ref={bar}
      className="sticky bottom-0 z-20 -mx-4 -mb-4 space-y-2 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] data-keyboard:py-2"
    >
      {children}
    </div>
  );
}
