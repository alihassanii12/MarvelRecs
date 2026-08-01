"use client";
import { useState } from "react";

interface StarRatingProps {
  value: number;
  onChange?: (v: number) => void;
  readonly?: boolean;
  size?: number;
}

export default function StarRating({ value, onChange, readonly = false, size = 20 }: StarRatingProps) {
  const [hover, setHover] = useState(0);
  const filled = Math.round((hover || value) / 2);

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
      {Array.from({ length: 5 }).map((_, i) => {
        const starVal = (i + 1) * 2;
        return (
          <button
            key={i}
            type="button"
            disabled={readonly}
            onClick={() => onChange?.(starVal)}
            onMouseEnter={() => !readonly && setHover(starVal)}
            onMouseLeave={() => !readonly && setHover(0)}
            style={{ background: "none", border: "none", padding: 1, cursor: readonly ? "default" : "pointer", transition: "transform .12s" }}
            aria-label={`Rate ${starVal}/10`}
          >
            <svg width={size} height={size} viewBox="0 0 24 24"
              fill={i < filled ? "#f5c518" : "none"}
              stroke={i < filled ? "#f5c518" : "var(--border2)"}
              strokeWidth={1.5}
              style={{ display: "block", transition: "fill .12s, stroke .12s" }}
            >
              <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" />
            </svg>
          </button>
        );
      })}
      {value > 0 && (
        <span style={{ marginLeft: 6, fontSize: ".8rem", color: "var(--muted)" }}>{value}/10</span>
      )}
    </div>
  );
}
