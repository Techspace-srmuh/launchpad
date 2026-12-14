"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Progressive enhancement: content stays visible until it is observed. */
export function ScrollReveal() {
  const pathname = usePathname();
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.querySelector("main");
    if (!root) return;
    const selector = ".workflow-panel, .student-section, .student-next-panel";
    // Let the browser batch geometry checks. Never hide content while waiting for a callback.
    const seen = new WeakSet<Element>();
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (seen.has(entry.target)) continue;
        seen.add(entry.target);
        if (!motion.matches && !entry.target.parentElement?.closest(selector)) {
          entry.target.animate([
            { opacity: 0.65, transform: "translateY(6px)" },
            { opacity: 1, transform: "translateY(0)" },
          ], { duration: 220, easing: "ease-out" });
        }
      }
    });
    function observe(element: Element) {
      if (!seen.has(element)) observer.observe(element);
    }
    root.querySelectorAll(selector).forEach(observe);
    const mutations = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!(node instanceof Element)) continue;
          if (node.matches(selector)) observe(node);
          node.querySelectorAll(selector).forEach(observe);
        }
        for (const node of record.removedNodes) {
          if (!(node instanceof Element) || node.isConnected) continue;
          observer.unobserve(node);
          node.querySelectorAll(selector).forEach((child) => observer.unobserve(child));
        }
      }
    });
    mutations.observe(root, { childList: true, subtree: true });
    return () => { mutations.disconnect(); observer.disconnect(); };
  }, [pathname]);
  return null;
}
