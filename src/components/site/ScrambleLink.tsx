"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

// A text link whose letters shuffle and settle into place when it appears
// and again when you point at it.
export default function ScrambleLink({
  href,
  children,
  delay = 0,
  external = false,
}: {
  href: string;
  children: string;
  delay?: number;
  external?: boolean;
}) {
  const [text, setText] = useState(children);
  const frame = useRef(0);

  const scramble = useCallback(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    cancelAnimationFrame(frame.current);
    let step = 0;
    const end = children.length * 2 + 8;
    const tick = () => {
      step++;
      setText(
        children
          .split("")
          .map((ch, i) => (ch === " " || step > i * 2 + 8 ? ch : LETTERS[Math.floor(Math.random() * LETTERS.length)]))
          .join(""),
      );
      if (step < end) frame.current = requestAnimationFrame(tick);
    };
    tick();
  }, [children]);

  useEffect(() => {
    const timer = setTimeout(scramble, delay);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame.current);
    };
  }, [scramble, delay]);

  const label = <span aria-hidden>{text}</span>;
  const shared = { className: "scramble", "aria-label": children, onMouseEnter: scramble, onFocus: scramble };

  return external ? (
    <a href={href} target="_blank" rel="noreferrer" {...shared}>{label}</a>
  ) : (
    <Link href={href} {...shared}>{label}</Link>
  );
}
