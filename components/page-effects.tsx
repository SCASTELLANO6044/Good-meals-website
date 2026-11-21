"use client";

import { useEffect } from "react";

export function PageEffects() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const items = document.querySelectorAll<HTMLElement>("[data-reveal]");
    let observer: IntersectionObserver | undefined;
    if (!reduced && "IntersectionObserver" in window) {
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.remove("reveal-pending");
            observer?.unobserve(entry.target);
          }
        }
      }, { threshold: 0.14 });
      items.forEach(item => {
        // Only animate below the fold; SSR content is visible without JavaScript.
        if (item.getBoundingClientRect().top >= window.innerHeight) item.classList.add("reveal-pending");
        observer?.observe(item);
      });
    }
    return () => {
      observer?.disconnect();
      items.forEach(item => item.classList.remove("reveal-pending"));
    };
  }, []);
  return null;
}
