"use client";

import { useEffect, useRef } from "react";

const words = ["Emanuel", "Avina"];

// The name, sized so it spans the full width of the screen. On phones the
// two words stack and "Emanuel" spans the width.
export default function FitName() {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.fontSize = "100px";
      const boxes = Array.from(el.children).map((c) => c.getBoundingClientRect());
      const span = Math.max(...boxes.map((b) => b.right)) - Math.min(...boxes.map((b) => b.left));
      const available = document.documentElement.clientWidth * 0.96;
      el.style.fontSize = `${(100 * available) / span}px`;
    };
    fit();
    document.fonts?.ready.then(fit);
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  let n = 0;
  return (
    <h1 ref={ref} className="name" aria-label="Emanuel Avina">
      {words.map((word) => (
        <span key={word} className="name-word" aria-hidden>
          {word.split("").map((letter, i) => (
            <span key={i} className="name-letter" style={{ animationDelay: `${0.25 + n++ * 0.055}s` }}>
              {letter}
            </span>
          ))}
        </span>
      ))}
    </h1>
  );
}
