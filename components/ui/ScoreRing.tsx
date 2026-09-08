"use client";

import { useEffect, useState, useRef } from "react";

export default function ScoreRing({ score }: { score: number }) {
  const [display, setDisplay] = useState(0);
  const ref = useRef<SVGCircleElement>(null);
  const R = 38;
  const circumference = 2 * Math.PI * R;
  const color =
    score >= 65
      ? "#f43f5e"
      : score >= 40
        ? "#f59e0b"
        : "#9ca3af";
  const bg = "#f0f2f7";

  useEffect(() => {
    const dur = 900;
    const start = performance.now();
    const from = 0;
    const to = score;
    function tick(now: number) {
      const elapsed = now - start;
      const progress = Math.min(elapsed / dur, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(from + (to - from) * eased));
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);

    if (ref.current) {
      ref.current.style.strokeDashoffset = String(circumference);
      requestAnimationFrame(() => {
        setTimeout(() => {
          if (ref.current) {
            ref.current.style.transition = "stroke-dashoffset 1.1s cubic-bezier(0.22,1,0.36,1)";
            ref.current.style.strokeDashoffset = String(
              circumference - (score / 100) * circumference
            );
          }
        }, 60);
      });
    }
  }, [score, circumference]);

  return (
    <div className="score-ring-wrapper">
      <svg className="score-ring-svg" viewBox="0 0 88 88">
        <circle
          cx="44"
          cy="44"
          r={R}
          fill="none"
          stroke={bg}
          strokeWidth="5.5"
        />
        <circle
          ref={ref}
          cx="44"
          cy="44"
          r={R}
          fill="none"
          stroke={color}
          strokeWidth="5.5"
          strokeDasharray={circumference}
          strokeDashoffset={circumference}
          strokeLinecap="round"
          transform="rotate(-90 44 44)"
        />
      </svg>
      <div className="score-ring-number" style={{ color }}>
        <span className="text-2xl font-extrabold" dir="ltr">
          {display.toLocaleString("fa-IR")}
        </span>
        <span className="mt-0.5 text-[10px] font-medium text-gray-400">
          Deal Score
        </span>
      </div>
    </div>
  );
}