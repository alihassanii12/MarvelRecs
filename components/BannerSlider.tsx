"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { Movie, MovieDetail } from "@/lib/api";

/* BannerSlider receives Movie (list shape) but some fields like
   runtime_min / plot may be present if a full MovieDetail was passed.
   We cast safely so TS doesn't complain. */
type BannerMovie = Movie & Partial<Pick<MovieDetail, "runtime_min" | "plot">>;

interface Props {
  movies: BannerMovie[];
  autoInterval?: number;
}

const ChevronLeft = () => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
    <polyline points="15 18 9 12 15 6" />
  </svg>
);
const ChevronRight = () => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
    <polyline points="9 18 15 12 9 6" />
  </svg>
);
const StarIcon = () => (
  <svg width={13} height={13} viewBox="0 0 24 24" fill="#f5c518">
    <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" />
  </svg>
);

export default function BannerSlider({ movies, autoInterval = 4500 }: Props) {
  const [active, setActive]     = useState(0);
  const [paused, setPaused]     = useState(false);
  const [animDir, setAnimDir]   = useState<"left" | "right">("right");
  const [visible, setVisible]   = useState(true);
  const timerRef = useRef<ReturnType<typeof setInterval>>(null!);
  const total    = movies.length;

  /* ── transition helper ── */
  const goTo = useCallback((idx: number, dir: "left" | "right") => {
    setVisible(false);
    setAnimDir(dir);
    setTimeout(() => {
      setActive(((idx % total) + total) % total);
      setVisible(true);
    }, 220);
  }, [total]);

  const next = useCallback(() => goTo(active + 1, "right"), [active, goTo]);
  const prev = useCallback(() => goTo(active - 1, "left"),  [active, goTo]);

  /* ── auto scroll ── */
  useEffect(() => {
    if (paused || total === 0) return;
    timerRef.current = setInterval(next, autoInterval);
    return () => clearInterval(timerRef.current);
  }, [paused, next, autoInterval, total]);

  if (total === 0) return null;

  const movie = movies[active];
  const rating = movie.imdb_rating ?? movie.tmdb_rating;

  return (
    <div
      style={{ position: "relative", width: "100%", overflow: "hidden", userSelect: "none" }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* ── Slide ─────────────────────────────────────────── */}
      <div style={{
        position: "relative",
        width: "100%",
        aspectRatio: "21/8",          /* wide cinematic ratio */
        minHeight: 260,
        maxHeight: 480,
        background: "#0a0a0a",
        overflow: "hidden",
      }}>
        {/* Background poster (blurred) */}
        <Image
          key={`bg-${movie.id}`}
          src={movie.poster_url || "https://placehold.co/1400x533/111/333?text="}
          alt=""
          fill
          sizes="100vw"
          style={{
            objectFit: "cover",
            objectPosition: "center top",
            filter: "blur(28px) brightness(.35) saturate(1.4)",
            transform: "scale(1.08)",
          }}
          unoptimized
          priority
        />

        {/* Sharp poster on the right */}
        <div style={{
          position: "absolute", right: 0, top: 0, bottom: 0,
          width: "clamp(130px, 22%, 240px)",
          overflow: "hidden",
          maskImage: "linear-gradient(to right, transparent 0%, black 35%)",
          WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 35%)",
        }}>
          <Image
            key={`poster-${movie.id}`}
            src={movie.poster_url || "https://placehold.co/240x360/111/333?text="}
            alt={movie.title}
            fill
            sizes="240px"
            style={{ objectFit: "cover", objectPosition: "center top" }}
            unoptimized
            priority
          />
        </div>

        {/* Content overlay — slides in */}
        <div style={{
          position: "absolute", inset: 0,
          display: "flex", alignItems: "flex-end",
          padding: "clamp(16px,4vw,40px)",
          opacity: visible ? 1 : 0,
          transform: visible
            ? "translateX(0)"
            : animDir === "right" ? "translateX(-28px)" : "translateX(28px)",
          transition: "opacity .22s ease, transform .22s ease",
        }}>
          <div style={{ maxWidth: "65%", paddingRight: 16 }}>
            {/* Universe + Phase pill */}
            {(movie.universe || movie.mcu_phase) && (
              <div style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "3px 10px", borderRadius: 99, marginBottom: 10,
                background: "rgba(232,69,26,.18)",
                border: "1px solid rgba(232,69,26,.4)",
              }}>
                <span style={{ fontSize: ".65rem", fontWeight: 700, color: "var(--accent)", letterSpacing: ".08em", textTransform: "uppercase" }}>
                  {movie.universe ?? ""}{movie.mcu_phase ? ` · ${movie.mcu_phase}` : ""}
                </span>
              </div>
            )}

            {/* Title */}
            <h2 style={{
              fontSize: "clamp(1.2rem, 3.5vw, 2.2rem)",
              fontWeight: 800,
              lineHeight: 1.15,
              letterSpacing: "-.03em",
              color: "#fff",
              marginBottom: 8,
              textShadow: "0 2px 12px rgba(0,0,0,.8)",
            }} className="clamp-2">
              {movie.title}
            </h2>

            {/* Meta row */}
            <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
              {movie.year && (
                <span style={{ fontSize: ".8rem", color: "rgba(255,255,255,.7)", fontWeight: 500 }}>
                  {movie.year}
                </span>
              )}
              {movie.runtime_min && (
                <span style={{ fontSize: ".8rem", color: "rgba(255,255,255,.5)" }}>
                  {movie.runtime_min} min
                </span>
              )}
              {rating && (
                <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <StarIcon />
                  <span style={{ fontSize: ".8rem", fontWeight: 700, color: "#f5c518" }}>{rating}</span>
                </span>
              )}
              {movie.genre && (
                <span style={{ fontSize: ".75rem", color: "rgba(255,255,255,.5)" }} className="clamp-1">
                  {movie.genre.split(",").slice(0, 2).map(g => g.trim()).join(" · ")}
                </span>
              )}
            </div>

            {/* Plot */}
            {movie.plot && (
              <p style={{
                fontSize: ".82rem", color: "rgba(255,255,255,.65)",
                lineHeight: 1.55, marginBottom: 16,
                display: "-webkit-box", WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical", overflow: "hidden",
              }}>
                {movie.plot}
              </p>
            )}

            {/* CTA */}
            <Link href={`/movies/${movie.id}`}
              style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "8px 20px", borderRadius: 8,
                background: "var(--accent)", color: "#fff",
                textDecoration: "none", fontWeight: 700, fontSize: ".82rem",
                transition: "background .15s",
              }}
              onMouseEnter={e => ((e.currentTarget as HTMLElement).style.background = "var(--accent2)")}
              onMouseLeave={e => ((e.currentTarget as HTMLElement).style.background = "var(--accent)")}
            >
              View Details
              <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round"><line x1={5} y1={12} x2={19} y2={12} /><polyline points="12 5 19 12 12 19" /></svg>
            </Link>
          </div>
        </div>

        {/* ── Prev / Next arrows ── */}
        <button
          onClick={prev}
          aria-label="Previous"
          style={{
            position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)",
            width: 36, height: 36, borderRadius: "50%",
            background: "rgba(0,0,0,.55)", backdropFilter: "blur(6px)",
            border: "1px solid rgba(255,255,255,.12)",
            color: "#fff", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
            transition: "background .15s",
          }}
          onMouseEnter={e => ((e.currentTarget as HTMLElement).style.background = "rgba(232,69,26,.8)")}
          onMouseLeave={e => ((e.currentTarget as HTMLElement).style.background = "rgba(0,0,0,.55)")}
        >
          <ChevronLeft />
        </button>
        <button
          onClick={next}
          aria-label="Next"
          style={{
            position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)",
            width: 36, height: 36, borderRadius: "50%",
            background: "rgba(0,0,0,.55)", backdropFilter: "blur(6px)",
            border: "1px solid rgba(255,255,255,.12)",
            color: "#fff", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
            transition: "background .15s",
          }}
          onMouseEnter={e => ((e.currentTarget as HTMLElement).style.background = "rgba(232,69,26,.8)")}
          onMouseLeave={e => ((e.currentTarget as HTMLElement).style.background = "rgba(0,0,0,.55)")}
        >
          <ChevronRight />
        </button>
      </div>

      {/* ── Dots ──────────────────────────────────────────── */}
      <div style={{
        display: "flex", justifyContent: "center", alignItems: "center",
        gap: 6, padding: "10px 0 4px",
      }}>
        {movies.map((_, i) => (
          <button
            key={i}
            aria-label={`Go to slide ${i + 1}`}
            onClick={() => goTo(i, i > active ? "right" : "left")}
            style={{
              width:  i === active ? 22 : 7,
              height: 7,
              borderRadius: 99,
              border: "none",
              cursor: "pointer",
              transition: "width .28s cubic-bezier(.4,0,.2,1), background .2s",
              background: i === active ? "var(--accent)" : "var(--border2)",
              padding: 0,
              flexShrink: 0,
            }}
          />
        ))}
      </div>
    </div>
  );
}
