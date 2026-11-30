"use client";

import { useEffect, useState } from "react";

type TypewriterTextProps = {
  text: string;
  className?: string;
  /** Milliseconds between characters */
  speedMs?: number;
};

export function TypewriterText({
  text,
  className,
  speedMs = 45,
}: TypewriterTextProps) {
  const [visibleLength, setVisibleLength] = useState(0);
  const [showCaret, setShowCaret] = useState(true);

  useEffect(() => {
    setVisibleLength(0);
    setShowCaret(true);
    let index = 0;

    const typing = window.setInterval(() => {
      index += 1;
      setVisibleLength(index);
      if (index >= text.length) {
        window.clearInterval(typing);
        window.setTimeout(() => setShowCaret(false), 700);
      }
    }, speedMs);

    return () => {
      window.clearInterval(typing);
    };
  }, [text, speedMs]);

  return (
    <span className={className} aria-label={text}>
      {text.slice(0, visibleLength)}
      {showCaret ? (
        <span className="ml-0.5 text-indigo-300 animate-pulse" aria-hidden>
          |
        </span>
      ) : null}
    </span>
  );
}