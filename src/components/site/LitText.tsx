"use client";

import { useEffect, useRef } from "react";

// Words light up as the reader scrolls past, like sun crossing a floor.
export default function LitText({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const words = Array.from(el.querySelectorAll("span"));
    const update = () => {
      const box = el.getBoundingClientRect();
      const start = window.innerHeight * 0.88;
      const end = window.innerHeight * 0.45;
      const progress = (start - box.top) / (start - end + box.height);
      // At the bottom of the page there is no more scrolling, so light it all.
      const atEnd = window.innerHeight + window.scrollY >= document.body.scrollHeight - 4;
      words.forEach((word, i) => word.classList.toggle("is-dim", !atEnd && i / words.length > progress));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <p ref={ref} className={`scroll-lit ${className}`}>
      {text.split(" ").map((word, i) => (
        <span key={i}>{word} </span>
      ))}
    </p>
  );
}
