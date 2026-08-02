"use client";
import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  moviesApi, recommendApi, userApi,
  Movie, MovieDetail, RatingEntry,
} from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import Badge from "@/components/Badge";
import StarRating from "@/components/StarRating";
import MovieGrid from "@/components/MovieGrid";
import Spinner from "@/components/Spinner";

const FALLBACK = "https://placehold.co/340x510/111118/555577?text=No+Image";

export default function MovieDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const numId = Number(id);

  const [movie, setMovie]     = useState<MovieDetail | null>(null);
  const [similar, setSimilar] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState("");

  const [isFav, setIsFav]       = useState(false);
  const [isWatched, setIsWatched] = useState(false);
  const [userRating, setUserRating] = useState<RatingEntry | null>(null);
  const [ratingScore, setRatingScore] = useState(0);
  const [review, setReview]     = useState("");
  const [busy, setBusy]         = useState(false);
  const [showRatingForm, setShowRatingForm] = useState(false);

  useEffect(() => {
    if (!numId) return;
    setLoading(true);

    moviesApi.detail(numId)
      .then(async (m) => {
        setMovie(m);

        // Try NLP similar first, fallback to genre-based if empty
        try {
          const nlpResults = await recommendApi.similar(numId, 8);
          if (nlpResults.length > 0) {
            setSimilar(nlpResults.map(r => r.movie));
          } else {
            // Fallback: same genre movies
            const firstGenre = m.genre?.split(",")[0].trim() || "";
            const fallback = await moviesApi.list({
              genre: firstGenre,
              canon: m.is_mcu_canon ? "true" : "",
            });
            setSimilar(
              fallback.results
                .filter(mv => mv.id !== numId)
                .slice(0, 8)
            );
          }
        } catch {
          // Fallback on any error
          try {
            const firstGenre = m.genre?.split(",")[0].trim() || "Action";
            const fallback = await moviesApi.list({ genre: firstGenre });
            setSimilar(fallback.results.filter(mv => mv.id !== numId).slice(0, 8));
          } catch { /* silent */ }
        }
      })
      .catch(() => setError("Movie not found."))
      .finally(() => setLoading(false));
  }, [numId]);

  const loadUserState = useCallback(async () => {
    if (!isAuthenticated || !numId) return;
    const [favs, hist, rats] = await Promise.all([
      userApi.getFavorites(), userApi.getHistory(), userApi.getRatings(),
    ]);
    setIsFav(favs.some(f => f.movie === numId));
    setIsWatched(hist.some(h => h.movie === numId));
    const r = rats.find(r => r.movie === numId);
    if (r) { setUserRating(r); setRatingScore(r.score); setReview(r.review || ""); }
  }, [isAuthenticated, numId]);

  useEffect(() => { loadUserState(); }, [loadUserState]);

  async function toggleFav() {
    if (!isAuthenticated) { router.push("/login"); return; }
    setBusy(true);
    try {
      if (isFav) { await userApi.removeFavorite(numId); setIsFav(false); }
      else { await userApi.addFavorite(numId); setIsFav(true); }
    } finally { setBusy(false); }
  }

  async function toggleWatch() {
    if (!isAuthenticated) { router.push("/login"); return; }
    setBusy(true);
    try {
      if (isWatched) { await userApi.removeWatch(numId); setIsWatched(false); }
      else { await userApi.addWatch(numId); setIsWatched(true); }
    } finally { setBusy(false); }
  }

  async function submitRating() {
    if (!ratingScore) return;
    setBusy(true);
    try {
      const r = await userApi.rateMovie(numId, ratingScore, review);
      setUserRating(r); setShowRatingForm(false);
    } finally { setBusy(false); }
  }

  async function deleteRating() {
    setBusy(true);
    try {
      await userApi.deleteRating(numId);
      setUserRating(null); setRatingScore(0); setReview("");
    } finally { setBusy(false); }
  }

  if (loading) return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"center", minHeight:400 }}>
      <Spinner size={40} />
    </div>
  );
  if (error || !movie) return (
    <div style={{ maxWidth: 1280, margin:"0 auto", padding:"80px 20px", textAlign:"center" }}>
      <p style={{ color:"var(--muted)", marginBottom:16 }}>{error || "Movie not found."}</p>
      <Link href="/browse" style={{ color:"var(--accent)", textDecoration:"underline", fontSize:".9rem" }}>Back to Browse</Link>
    </div>
  );

  const imdbRating = movie.imdb_rating ?? movie.tmdb_rating;

  return (
    <div className="page-wrap animate-fade-in" style={{ paddingTop: 28, paddingBottom: 60 }}>

      {/* Breadcrumb */}
      <nav style={{ display:"flex", gap:6, alignItems:"center", fontSize:".78rem", color:"var(--muted)", marginBottom:24, flexWrap:"wrap" }}>
        <Link href="/" style={{ color:"var(--muted)", textDecoration:"none" }}>Home</Link>
        <span>/</span>
        <span style={{ color:"var(--text)" }} className="clamp-1">{movie.title}</span>
      </nav>

      {/* ── Main layout ─────────────────────────────────────── */}
      <div className="detail-grid" style={{ marginBottom: 52 }}>

        {/* Poster */}
        <div className="poster-col">
          <div style={{
            position:"relative",
            width:"100%",
            paddingBottom:"150%",   /* 2:3 aspect ratio */
            borderRadius:14,
            overflow:"hidden",
            border:"1px solid var(--border)",
            background:"var(--surface2)",
          }}>
            <Image
              src={movie.poster_url || FALLBACK}
              alt={movie.title}
              fill
              sizes="280px"
              style={{ objectFit:"cover" }}
              unoptimized
              priority
            />
          </div>

          {/* Action buttons */}
          <div style={{ display:"flex", flexDirection:"column", gap:8, marginTop:12 }}>
            <ActionBtn active={isWatched} disabled={busy} onClick={toggleWatch}>
              {isWatched ? "✓  Watched" : "+  Mark as Watched"}
            </ActionBtn>
            <ActionBtn active={isFav} disabled={busy} onClick={toggleFav}>
              {isFav ? "♥  In Favorites" : "♡  Add to Favorites"}
            </ActionBtn>
            <ActionBtn active={false} disabled={busy} onClick={() => {
              if (!isAuthenticated) { router.push("/login"); return; }
              setShowRatingForm(v => !v);
            }}>
              {userRating ? `★  Your rating: ${userRating.score}/10` : "☆  Rate this movie"}
            </ActionBtn>
          </div>

          {/* Rating form */}
          {showRatingForm && (
            <div className="card animate-fade-up" style={{ padding:14, marginTop:10, display:"flex", flexDirection:"column", gap:10 }}>
              <p style={{ fontSize:".82rem", fontWeight:600, color:"var(--text)" }}>Rate this movie</p>
              <StarRating value={ratingScore} onChange={setRatingScore} size={22} />
              <textarea
                value={review}
                onChange={e => setReview(e.target.value)}
                placeholder="Short review (optional)…"
                rows={3}
                style={{
                  background:"var(--surface2)", border:"1px solid var(--border)", borderRadius:8,
                  color:"var(--text)", fontSize:".8rem", padding:"8px 10px",
                  resize:"none", width:"100%",
                }}
              />
              <div style={{ display:"flex", gap:8 }}>
                <button onClick={submitRating} disabled={!ratingScore || busy} className="btn btn-primary" style={{ flex:1, height:34, fontSize:".78rem" }}>
                  Save
                </button>
                {userRating && (
                  <button onClick={deleteRating} className="btn btn-ghost" style={{ height:34, padding:"0 12px", fontSize:".78rem", color:"var(--red)", borderColor:"#4d2020" }}>
                    Remove
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          {/* Title */}
          <h1 style={{ fontSize:"clamp(1.5rem,3.5vw,2.4rem)", fontWeight:800, letterSpacing:"-.04em", color:"var(--text)", lineHeight:1.15, marginBottom:10 }}>
            {movie.title}
          </h1>

          {/* Meta chips */}
          <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:16, alignItems:"center" }}>
            {movie.year && <span style={{ fontSize:".82rem", color:"var(--muted)" }}>{movie.year}</span>}
            {movie.runtime_min && <span style={{ fontSize:".82rem", color:"var(--muted)" }}>· {movie.runtime_min} min</span>}
            {movie.rated && <Badge label={movie.rated} />}
            {movie.is_mcu_canon && <Badge label="MCU Canon" variant="accent" />}
            {movie.is_tv_series && <Badge label="Series" />}
          </div>

          {/* Ratings bar */}
          {(imdbRating || movie.rt_score || movie.metacritic_score) && (
            <div style={{
              display:"flex", gap:20, flexWrap:"wrap",
              background:"var(--surface2)", border:"1px solid var(--border)",
              borderRadius:10, padding:"12px 16px", marginBottom:18,
            }}>
              {imdbRating && <RatingPill label="IMDb" value={`⭐ ${imdbRating}`} gold />}
              {movie.rt_score && <RatingPill label="RT" value={`${movie.rt_score}%`} />}
              {movie.metacritic_score && <RatingPill label="Metacritic" value={String(movie.metacritic_score)} />}
              {userRating && <RatingPill label="Your Rating" value={`${userRating.score}/10`} gold />}
            </div>
          )}

          {/* Tagline */}
          {movie.tagline && (
            <p style={{ fontStyle:"italic", color:"var(--muted)", fontSize:".875rem", marginBottom:14, borderLeft:"2px solid var(--border2)", paddingLeft:12 }}>
              &ldquo;{movie.tagline}&rdquo;
            </p>
          )}

          {/* Plot */}
          {movie.plot && (
            <p style={{ color:"#c8c8d8", fontSize:".9rem", lineHeight:1.7, marginBottom:18 }}>
              {movie.plot}
            </p>
          )}

          {/* Genre chips */}
          {movie.genre && (
            <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:18 }}>
              {movie.genre.split(",").map(g => (
                <Link key={g} href={`/browse?genre=${g.trim()}`} style={{ textDecoration:"none" }}>
                  <Badge label={g.trim()} />
                </Link>
              ))}
            </div>
          )}

          {/* Details grid */}
          <div className="info-grid" style={{ marginBottom: 24 }}>
            {movie.director && <DetailRow label="Director" value={movie.director} />}
            {movie.universe && <DetailRow label="Universe" value={movie.universe} />}
            {movie.mcu_phase && <DetailRow label="Phase" value={movie.mcu_phase} />}
            {movie.collection_name && <DetailRow label="Collection" value={movie.collection_name} />}
            {movie.language && <DetailRow label="Language" value={movie.language} />}
            {movie.country && <DetailRow label="Country" value={movie.country} />}
            {movie.box_office_usd ? <DetailRow label="Box Office" value={`$${movie.box_office_usd.toLocaleString()}`} /> : null}
            {movie.awards && movie.awards !== "N/A" && <DetailRow label="Awards" value={movie.awards} />}
            {movie.season_count ? <DetailRow label="Seasons" value={`${movie.season_count}`} /> : null}
            {movie.network && <DetailRow label="Network" value={movie.network} />}
          </div>

          {/* Cast */}
          {movie.cast_members.length > 0 && (
            <div>
              <p style={{ fontWeight:600, fontSize:".85rem", color:"var(--muted)", letterSpacing:".06em", textTransform:"uppercase", marginBottom:12 }}>
                Cast
              </p>
              <div className="cast-grid">
                {movie.cast_members.slice(0, 8).map(c => (
                  <div key={c.id} style={{
                    display:"flex", alignItems:"center", gap:8,
                    background:"var(--surface2)", border:"1px solid var(--border)",
                    borderRadius:10, padding:"7px 10px",
                  }}>
                    {c.profile_path ? (
                      <div style={{ position:"relative", width:28, height:28, borderRadius:"50%", overflow:"hidden", flexShrink:0 }}>
                        <Image src={c.profile_path} alt={c.actor_name} fill style={{ objectFit:"cover" }} unoptimized />
                      </div>
                    ) : (
                      <div style={{
                        width:28, height:28, borderRadius:"50%",
                        background:"var(--border)", display:"flex", alignItems:"center",
                        justifyContent:"center", fontSize:".7rem", color:"var(--muted)", flexShrink:0,
                      }}>
                        {c.actor_name[0]}
                      </div>
                    )}
                    <div>
                      <p style={{ fontSize:".75rem", fontWeight:600, color:"var(--text)", lineHeight:1.2 }}>{c.actor_name}</p>
                      {c.character && <p style={{ fontSize:".65rem", color:"var(--muted)" }}>{c.character}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Similar movies */}
      {similar.length > 0 && (
        <section>
          <h2 style={{ fontSize:"1.2rem", fontWeight:700, color:"var(--text)", marginBottom:16, letterSpacing:"-.02em" }}>
            You Might Also Like
          </h2>
          <MovieGrid movies={similar} />
        </section>
      )}
    </div>
  );
}

function ActionBtn({ active, disabled, onClick, children }: {
  active: boolean; disabled: boolean; onClick: () => void; children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="btn"
      style={{
        height:38, fontSize:".8rem", justifyContent:"flex-start",
        background: active ? "var(--accentbg)" : "var(--surface2)",
        color: active ? "var(--accent)" : "var(--muted)",
        border: `1px solid ${active ? "var(--accentbdr)" : "var(--border)"}`,
        transition: "all .18s",
      }}
    >
      {children}
    </button>
  );
}

function RatingPill({ label, value, gold }: { label: string; value: string; gold?: boolean }) {
  return (
    <div style={{ textAlign:"center" }}>
      <p style={{ fontSize:".68rem", color:"var(--muted)", marginBottom:2, textTransform:"uppercase", letterSpacing:".05em" }}>{label}</p>
      <p style={{ fontSize:"1rem", fontWeight:700, color: gold ? "#f5c518" : "var(--text)" }}>{value}</p>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p style={{ fontSize:".68rem", color:"var(--muted)", textTransform:"uppercase", letterSpacing:".05em", marginBottom:2 }}>{label}</p>
      <p style={{ fontSize:".85rem", fontWeight:500, color:"var(--text)" }}>{value}</p>
    </div>
  );
}
