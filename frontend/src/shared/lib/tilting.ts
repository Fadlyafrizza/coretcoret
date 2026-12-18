import { useEffect, useRef } from "react";
import gsap from "gsap";

// nyomot dari orang lain :3

export function useTilt<T extends HTMLElement>(max = 8) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover)").matches) return;

    gsap.set(el, { transformPerspective: 800, transformOrigin: "center" });

    const rotateX = gsap.quickTo(el, "rotationX", { duration: 0.4, ease: "power3.out" });
    const rotateY = gsap.quickTo(el, "rotationY", { duration: 0.4, ease: "power3.out" });

    function onMove(event: PointerEvent) {
      const rect = el!.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;

      rotateY(x * max * 2);
      rotateX(-y * max * 2);
    }

    function onLeave() {
      rotateX(0);
      rotateY(0);
    }

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);

    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      gsap.killTweensOf(el);
    };
  }, [max]);

  return ref;
}
