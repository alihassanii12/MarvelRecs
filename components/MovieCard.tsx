"use client";
import Link from "next/link";
import Image from "next/image";
import { Movie } from "@/lib/api";

const FALLBACK = "https://placehold.co/300x450/111118/555577?text=No+Image";

interface MovieCardProps {
  movie: Movie;
  score?: number;
  showScore?: boolean;
}

export default function MovieCard({ movie, score, showScore }: MovieCardProps) {
  const rating = movie.imdb_rating ?? movie.tmdb_rating;

  return (
    <Link href={`/movies/${movie.id}`} style={{ textDecoration: "none", display: "block" }} className="animate-fade-up">
      <div
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: 12,
          overflow: "hidden",
          transition: "border-color .2s, transform .2s, box-shadow .2s",
          height: "100%",
          display: "flex",
          flexDirection: "column",
        }}
        onMouseEnter={e => {
          const el = e.currentTarget as HTMLDivElement;
          el.style.borderColor = "var(--border2)";
          el.style.transform = "translateY(-3px)";
          el.style.boxShadow = "0 8px 32px rgba(0,0,0,.5)";
        }}
        onMouseLeave={e => {
          const el = e.currentTarget as HTMLDivElement;
          el.style.borderColor = "var(--border)";
          el.style.transform = "translateY(0)";
          el.style.boxShadow = "none";
        }}
      >
        {/* Poster */}
        <div style={{ position: "relative", width: "100%", aspectRatio: "2/3", background: "var(--surface2)", flexShrink: 0 }}>
          <Image
            src={movie.poster_url || FALLBACK}
            alt={movie.title}
            fill
            sizes="(max-width:640px) 50vw,(max-width:1024px) 33vw,20vw"
            style={{ objectFit: "cover" }}
            unoptimized
          />
          {/* Badges overlay */}
          <div style={{ position: "absolute", top: 8, left: 8, display: "flex", gap: 4, flexWrap: "wrap" }}>
            {movie.is_mcu_canon && (
              <span style={{
                background: "var(--accent)", color: "#fff",
                fontSize: ".6rem", fontWeight: 700, padding: "2px 7px",
                borderRadius: 99, letterSpacing: ".04em",
              }}>MCU</span>
            )}
            {movie.is_tv_series && (
              <span style={{
                background: "var(--surface2)", color: "var(--muted)",
                fontSize: ".6rem", fontWeight: 600, padding: "2px 7px",
                borderRadius: 99, border: "1px solid var(--border)",
              }}>TV</span>
            )}
          </div>
          {showScore && score !== undefined && (
            <div style={{
              position: "absolute", top: 8, right: 8,
              background: "rgba(10,10,15,.85)",
              backdropFilter: "blur(8px)",
              border: "1px solid var(--border2)",
              color: "var(--accent)", fontSize: ".65rem", fontWeight: 700,
              padding: "3px 7px", borderRadius: 99,
            }}>
              {Math.round(score * 100)}%
            </div>
          )}
        </div>

        {/* Info */}
        <div style={{ padding: "10px 12px 12px", display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
          <p style={{ fontSize: ".85rem", fontWeight: 600, color: "var(--text)", lineHeight: 1.35 }} className="clamp-2">
            {movie.title}
          </p>
          <p style={{ fontSize: ".72rem", color: "var(--muted)" }}>
            {movie.year ?? "—"}{movie.type ? ` · ${movie.type}` : ""}
          </p>

          {movie.genre && (
            <p style={{ fontSize: ".7rem", color: "var(--muted)" }} className="clamp-1">
              {movie.genre.split(",").slice(0, 2).join(", ")}
            </p>
          )}

          {rating && (
            <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: "auto", paddingTop: 4 }}>
              <svg width={11} height={11} viewBox="0 0 24 24" fill="#f5c518">
                <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" />
              </svg>
              <span style={{ fontSize: ".75rem", fontWeight: 600, color: "#f5c518" }}>{rating}</span>
              {movie.rt_score && (
                <span style={{ fontSize: ".7rem", color: "var(--muted)", marginLeft: 2 }}>· RT {movie.rt_score}%</span>
              )}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
