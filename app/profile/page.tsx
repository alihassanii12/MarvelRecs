"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  userApi, recommendApi,
  WatchEntry, RatingEntry, FavoriteEntry, RecommendResult,
} from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import MovieGrid from "@/components/MovieGrid";
import Spinner from "@/components/Spinner";

type Tab = "picks" | "history" | "ratings" | "favorites";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id:"picks",     label:"For You",   icon:"✦" },
  { id:"history",   label:"Watched",   icon:"▶" },
  { id:"ratings",   label:"Ratings",   icon:"★" },
  { id:"favorites", label:"Favorites", icon:"♥" },
];

export default function ProfilePage() {
  const { isAuthenticated, user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("picks");

  const [picks, setPicks]       = useState<RecommendResult[]>([]);
  const [picksMsg, setPicksMsg] = useState("");
  const [history, setHistory]   = useState<WatchEntry[]>([]);
  const [ratings, setRatings]   = useState<RatingEntry[]>([]);
  const [favorites, setFavorites] = useState<FavoriteEntry[]>([]);
  const [loading, setLoading]   = useState(false);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.push("/login");
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (!isAuthenticated) return;
    setLoading(true);
    const loaders: Record<Tab, () => Promise<void>> = {
      picks: async () => {
        const d = await recommendApi.forMe(12);
        if (Array.isArray(d)) { setPicks(d); setPicksMsg(""); }
        else { setPicks([]); setPicksMsg((d as { message: string }).message); }
      },
      history:   async () => setHistory(await userApi.getHistory()),
      ratings:   async () => setRatings(await userApi.getRatings()),
      favorites: async () => setFavorites(await userApi.getFavorites()),
    };
    loaders[tab]().finally(() => setLoading(false));
  }, [tab, isAuthenticated]);

  if (authLoading) return (
    <div style={{ display:"flex", justifyContent:"center", padding:"80px 0" }}><Spinner size={36} /></div>
  );
  if (!isAuthenticated) return null;

  return (
    <div className="page-wrap" style={{ paddingTop: 28, paddingBottom: 60 }}>

      {/* Profile header */}
      <div className="card animate-fade-up" style={{ padding:"20px 24px", marginBottom:24, display:"flex", alignItems:"center", gap:16 }}>
        {user?.profile_picture ? (
          <div style={{ position:"relative", width:52, height:52, borderRadius:"50%", overflow:"hidden", flexShrink:0 }}>
            <Image src={user.profile_picture} alt={user.username} fill style={{ objectFit:"cover" }} unoptimized />
          </div>
        ) : (
          <div style={{
            width:52, height:52, borderRadius:"50%",
            background:"var(--surface2)", border:"1px solid var(--border2)",
            display:"flex", alignItems:"center", justifyContent:"center",
            fontSize:"1.2rem", fontWeight:700, color:"var(--accent)", flexShrink:0,
          }}>
            {user?.username?.[0]?.toUpperCase()}
          </div>
        )}
        <div>
          <p style={{ fontWeight:700, fontSize:"1rem", color:"var(--text)" }}>{user?.username}</p>
          <p style={{ fontSize:".8rem", color:"var(--muted)" }}>{user?.email}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="tab-bar" style={{ marginBottom: 24 }}>
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            style={{
              padding:"8px 14px",
              fontSize:".82rem",
              fontWeight:600,
              background:"none",
              border:"none",
              borderBottom: tab === t.id ? "2px solid var(--accent)" : "2px solid transparent",
              color: tab === t.id ? "var(--text)" : "var(--muted)",
              cursor:"pointer",
              transition:"color .18s, border-color .18s",
              display:"flex", alignItems:"center", gap:5,
              flexShrink: 0,
            }}
          >
            <span style={{ fontSize:".75rem" }}>{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      {loading ? (
        <div style={{ display:"flex", justifyContent:"center", padding:"60px 0" }}><Spinner size={32} /></div>
      ) : (
        <div className="animate-fade-in">
          {/* For You */}
          {tab === "picks" && (
            <>
              <SectionHeader title="Personalized Picks" sub="Based on your watch history &amp; ratings" />
              {picksMsg
                ? <Empty text={picksMsg} href="/browse" linkText="Browse movies to get started" />
                : <MovieGrid results={picks} showScore />
              }
            </>
          )}

          {/* Watch History */}
          {tab === "history" && (
            <>
              <SectionHeader title="Watch History" sub={`${history.length} movies`} />
              {history.length === 0
                ? <Empty text="No movies marked as watched yet." href="/browse" linkText="Browse movies" />
                : <div className="card" style={{ overflow:"hidden" }}>
                    {history.map((h, i) => (
                      <MovieRow
                        key={h.id} href={`/movies/${h.movie}`}
                        movie={h.movie_detail}
                        meta={new Date(h.watched_at).toLocaleDateString()}
                        divider={i > 0}
                      />
                    ))}
                  </div>
              }
            </>
          )}

          {/* Ratings */}
          {tab === "ratings" && (
            <>
              <SectionHeader title="Your Ratings" sub={`${ratings.length} movies rated`} />
              {ratings.length === 0
                ? <Empty text="You haven't rated any movies yet." href="/browse" linkText="Find movies to rate" />
                : <div className="card" style={{ overflow:"hidden" }}>
                    {ratings.map((r, i) => (
                      <MovieRow
                        key={r.id} href={`/movies/${r.movie}`}
                        movie={r.movie_detail}
                        meta={<span style={{ color:"#f5c518", fontWeight:700 }}>★ {r.score}/10</span>}
                        divider={i > 0}
                      />
                    ))}
                  </div>
              }
            </>
          )}

          {/* Favorites */}
          {tab === "favorites" && (
            <>
              <SectionHeader title="Favorites" sub={`${favorites.length} movies`} />
              {favorites.length === 0
                ? <Empty text="No favorites added yet." href="/browse" linkText="Browse movies" />
                : <MovieGrid movies={favorites.map(f => f.movie_detail)} />
              }
            </>
          )}
        </div>
      )}
    </div>
  );
}

function SectionHeader({ title, sub }: { title: string; sub: string }) {
  return (
    <div style={{ display:"flex", alignItems:"baseline", gap:10, marginBottom:16 }}>
      <h2 style={{ fontWeight:700, fontSize:"1rem", color:"var(--text)" }}>{title}</h2>
      <span style={{ fontSize:".78rem", color:"var(--muted)" }} dangerouslySetInnerHTML={{ __html: sub }} />
    </div>
  );
}

function MovieRow({
  href, movie, meta, divider,
}: {
  href: string;
  movie: { title: string; year: number | null; poster_url: string | null; genre: string | null };
  meta: React.ReactNode;
  divider: boolean;
}) {
  return (
    <Link href={href} style={{ textDecoration:"none", display:"block" }}>
      <div style={{
        display:"flex", alignItems:"center", gap:12,
        padding:"10px 16px",
        borderTop: divider ? "1px solid var(--border)" : "none",
        transition:"background .15s",
      }}
        onMouseEnter={e => (e.currentTarget as HTMLDivElement).style.background = "var(--surface2)"}
        onMouseLeave={e => (e.currentTarget as HTMLDivElement).style.background = "transparent"}
      >
        <div style={{ position:"relative", width:36, height:52, borderRadius:5, overflow:"hidden", flexShrink:0, background:"var(--surface2)" }}>
          <Image
            src={movie.poster_url || "https://placehold.co/36x52/111118/555577?text=?"}
            alt={movie.title} fill style={{ objectFit:"cover" }} unoptimized
          />
        </div>
        <div style={{ flex:1, minWidth:0 }}>
          <p style={{ fontSize:".875rem", fontWeight:600, color:"var(--text)" }} className="clamp-1">{movie.title}</p>
          <p style={{ fontSize:".75rem", color:"var(--muted)" }}>
            {movie.year ?? "—"}{movie.genre ? ` · ${movie.genre.split(",")[0].trim()}` : ""}
          </p>
        </div>
        <span style={{ fontSize:".85rem", color:"var(--muted)", flexShrink:0 }}>{meta}</span>
      </div>
    </Link>
  );
}

function Empty({ text, href, linkText }: { text: string; href: string; linkText: string }) {
  return (
    <div style={{ padding:"60px 0", textAlign:"center" }}>
      <p style={{ color:"var(--muted)", fontSize:".9rem", marginBottom:12 }}>{text}</p>
      <Link href={href} style={{ color:"var(--accent)", fontSize:".85rem", fontWeight:600, textDecoration:"none" }}>{linkText}</Link>
    </div>
  );
}
