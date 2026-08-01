"use client";
import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { recommendApi, RecommendResult, Movie, moviesApi } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import MovieGrid from "@/components/MovieGrid";
import Spinner from "@/components/Spinner";

const GRID_COUNT   = 15;
const LS_LAST_QUERY = "mvrecs_last_query";

/* ── Icons ──────────────────────────────────────────────────────── */
const FilmIcon = () => (
  <svg width={16} height={16} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <rect x={2} y={2} width={20} height={20} rx={2} />
    <line x1={7} y1={2} x2={7} y2={22} />
    <line x1={17} y1={2} x2={17} y2={22} />
    <line x1={2} y1={12} x2={22} y2={12} />
  </svg>
);
const SparkIcon = () => (
  <svg width={13} height={13} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2l2.4 7.2H22l-6.2 4.5 2.4 7.3L12 17l-6.2 4 2.4-7.3L2 9.2h7.6z" />
  </svg>
);
const PersonIcon = () => (
  <svg width={13} height={13} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" /><circle cx={12} cy={7} r={4} />
  </svg>
);
const ShuffleIcon = () => (
  <svg width={13} height={13} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <polyline points="16 3 21 3 21 8" /><line x1={4} y1={20} x2={21} y2={3} />
    <polyline points="21 16 21 21 16 21" /><line x1={15} y1={15} x2={21} y2={21} />
  </svg>
);

/* ════════════════════════════════════════════════════════════════ */
function HomeContent() {
  const searchParams     = useSearchParams();
  const router           = useRouter();
  const { isAuthenticated } = useAuth();

  /* ── AI search results (from navbar "See all") ── */
  const [aiResults,  setAiResults]  = useState<RecommendResult[]>([]);
  const [aiLoading,  setAiLoading]  = useState(false);
  const [aiLabel,    setAiLabel]    = useState("");
  const [aiSearched, setAiSearched] = useState(false);

  /* ── Dynamic recommended section ── */
  const [dynMovies,   setDynMovies]   = useState<Movie[] | RecommendResult[]>([]);
  const [dynLabel,    setDynLabel]    = useState("Popular Titles");
  const [dynSublabel, setDynSublabel] = useState("");
  const [dynIsRec,    setDynIsRec]    = useState(false);
  const [dynLoading,  setDynLoading]  = useState(true);

  /* ── stat count ── */
  const [totalCount, setTotalCount] = useState(0);

  /* ── fetch total movie count for stat pill ── */
  useEffect(() => {
    moviesApi.list({}).then(d => setTotalCount(d.count)).catch(() => {});
  }, []);

  /* ── handle ?aiquery= from navbar ── */
  useEffect(() => {
    const aq = searchParams.get("aiquery");
    if (!aq) return;
    localStorage.setItem(LS_LAST_QUERY, aq);
    setAiLabel(aq); setAiLoading(true); setAiSearched(true);
    recommendApi.query(aq, 15)
      .then(d => setAiResults(d))
      .catch(() => {})
      .finally(() => setAiLoading(false));
  }, []); // eslint-disable-line

  /* ── dynamic section loader ── */
  useEffect(() => {
    let cancelled = false;

    async function load() {
      setDynLoading(true);
      try {
        /* 1. Logged in → personalized */
        if (isAuthenticated) {
          const res = await recommendApi.forMe(GRID_COUNT);
          if (!cancelled && Array.isArray(res) && res.length > 0) {
            setDynMovies(res);
            setDynLabel("Picked For You");
            setDynSublabel("Based on your watch history & ratings");
            setDynIsRec(true);
            return;
          }
        }

        /* 2. Last AI search → similar results */
        const lastQ = typeof window !== "undefined"
          ? localStorage.getItem(LS_LAST_QUERY) : null;

        if (lastQ) {
          const res = await recommendApi.query(lastQ, GRID_COUNT);
          if (!cancelled && res.length > 0) {
            setDynMovies(res);
            setDynLabel(`Because you searched "${lastQ}"`);
            setDynSublabel("AI-matched recommendations");
            setDynIsRec(true);
            return;
          }
        }

        /* 3. Guest / no history → rotate by 30-min slot */
        const slot = Math.floor((new Date().getHours() * 60 + new Date().getMinutes()) / 30) % 8;
        const ROTATIONS = [
          { filters: { canon: "true" },                  label: "MCU Canon Picks"    },
          { filters: { genre: "Action" },                label: "Top Action Movies"  },
          { filters: { genre: "Sci-Fi" },                label: "Sci-Fi Favourites"  },
          { filters: { type:  "series" },                label: "Popular Series"     },
          { filters: { genre: "Adventure" },             label: "Adventure Picks"    },
          { filters: { canon: "true", genre: "Comedy" }, label: "MCU Comedy Hits"    },
          { filters: { genre: "Animation" },             label: "Animated Marvel"    },
          { filters: {},                                 label: "All-Time Favourites" },
        ];

        const rot = ROTATIONS[slot];
        const data = await moviesApi.list(rot.filters as Parameters<typeof moviesApi.list>[0]);
        const shuffled = [...data.results]
          .sort(() => Math.random() - 0.5)
          .slice(0, GRID_COUNT);

        if (!cancelled) {
          setDynMovies(shuffled);
          setDynLabel(rot.label);
          setDynSublabel("Updates every visit");
          setDynIsRec(false);
        }
      } catch { /* silent */ }
      finally { if (!cancelled) setDynLoading(false); }
    }

    load();
    return () => { cancelled = true; };
  }, [isAuthenticated]);

  function clearAi() {
    setAiSearched(false); setAiResults([]); setAiLabel("");
    router.replace("/", { scroll: false });
  }

  function refreshDynamic() {
    localStorage.removeItem(LS_LAST_QUERY);
    window.location.reload();
  }

  const DynIcon = dynLabel.includes("You") || dynLabel.includes("your")
    ? PersonIcon : dynLabel.includes("searched") ? SparkIcon : ShuffleIcon;

  /* ─────────────────────────────────────────────────────────── */
  return (
    <div className="page-wrap" style={{ paddingTop: 0, paddingBottom: 72 }}>

      {/* ══ HERO ════════════════════════════════════════════════ */}
      <div style={{
        padding: "clamp(28px,5vw,44px) 0 clamp(24px,4vw,36px)",
        borderBottom: "1px solid var(--border)",
        marginBottom: "clamp(20px,4vw,32px)",
      }} className="animate-fade-up">

        <div style={{
          display: "inline-flex", alignItems: "center", gap: 7,
          padding: "4px 12px", marginBottom: 18,
          background: "var(--accentbg)", border: "1px solid var(--accentbdr)", borderRadius: 99,
        }}>
          <FilmIcon />
          <span style={{ fontSize: ".68rem", fontWeight: 700, color: "var(--accent)", letterSpacing: ".1em", textTransform: "uppercase" }}>
            Marvel Universe
          </span>
        </div>

        <div className="hero-row">
          <div>
            <h1 style={{
              fontSize: "clamp(1.6rem,5vw,2.8rem)", fontWeight: 900,
              lineHeight: 1.1, letterSpacing: "-.05em",
              color: "var(--text)", marginBottom: 10,
            }}>
              Every Marvel Film,<br />
              <span style={{ color: "var(--accent)" }}>All in One Place.</span>
            </h1>
            <p style={{
              fontSize: "clamp(.82rem,2vw,.95rem)",
              color: "var(--muted)", lineHeight: 1.65, maxWidth: 480,
            }}>
              Browse 161 movies &amp; series. Use AI search in the navbar
              to find movies by description.
            </p>
          </div>

          {totalCount > 0 && (
            <div className="stat-pills">
              {[
                { label: "Titles",    value: "161" },
                { label: "MCU Films", value: "33+" },
                { label: "Series",    value: "20+" },
              ].map(s => (
                <div key={s.label} style={{
                  padding: "10px 16px", textAlign: "center",
                  background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12,
                }}>
                  <p style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--text)", lineHeight: 1 }}>{s.value}</p>
                  <p style={{ fontSize: ".66rem", color: "var(--muted)", marginTop: 3, letterSpacing: ".04em" }}>{s.label}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ══ AI RESULTS ══════════════════════════════════════════ */}
      {aiSearched && (
        <section style={{ marginBottom: 44 }} className="animate-fade-in">
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:20, flexWrap:"wrap", gap:10 }}>
            <div style={{ display:"flex", alignItems:"center", gap:10 }}>
              <span style={{
                display:"flex", alignItems:"center", gap:5,
                padding:"3px 10px", borderRadius:99, fontSize:".65rem", fontWeight:700,
                background:"var(--accentbg)", border:"1px solid var(--accentbdr)", color:"var(--accent)",
              }}>
                <SparkIcon /> AI Results
              </span>
              <h2 style={{ fontSize:"1rem", fontWeight:700, color:"var(--text)" }}>
                &ldquo;{aiLabel}&rdquo;
              </h2>
              {!aiLoading && (
                <span style={{ fontSize:".78rem", color:"var(--muted)" }}>{aiResults.length} matches</span>
              )}
            </div>
            <button onClick={clearAi} className="btn btn-ghost" style={{ height:32, padding:"0 14px", fontSize:".78rem" }}>
              ← Back
            </button>
          </div>
          {aiLoading
            ? <div style={{ display:"flex", justifyContent:"center", padding:"70px 0" }}><Spinner size={36} /></div>
            : <MovieGrid results={aiResults} showScore />
          }
        </section>
      )}

      {/* ══ DYNAMIC RECOMMENDED SECTION ═════════════════════════ */}
      {!aiSearched && (
        <section>
          {/* Header */}
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:16, flexWrap:"wrap", gap:8 }}>
            <div style={{ display:"flex", alignItems:"center", gap:10, flexWrap:"wrap" }}>
              <h2 style={{ fontSize:"1.05rem", fontWeight:700, color:"var(--text)", letterSpacing:"-.02em" }}>
                {dynLabel}
              </h2>
              {dynSublabel && (
                <span style={{
                  display:"flex", alignItems:"center", gap:4,
                  fontSize:".68rem", fontWeight:600, color:"var(--muted)",
                  padding:"2px 8px", borderRadius:99,
                  background:"var(--surface2)", border:"1px solid var(--border)",
                }}>
                  <DynIcon /> {dynSublabel}
                </span>
              )}
            </div>
            <button
              onClick={refreshDynamic}
              title="Refresh suggestions"
              style={{
                background:"none", border:"1px solid var(--border)", borderRadius:8,
                padding:"4px 10px", color:"var(--muted)", cursor:"pointer",
                fontSize:".72rem", fontWeight:600,
                display:"flex", alignItems:"center", gap:5,
                transition:"border-color .15s, color .15s",
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = "var(--accent)"; (e.currentTarget as HTMLElement).style.color = "var(--accent)"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border)";  (e.currentTarget as HTMLElement).style.color = "var(--muted)";  }}
            >
              <ShuffleIcon /> Refresh
            </button>
          </div>

          {dynLoading ? (
            <div style={{ display:"flex", justifyContent:"center", padding:"60px 0" }}>
              <Spinner size={36} />
            </div>
          ) : dynIsRec ? (
            <MovieGrid results={dynMovies as RecommendResult[]} showScore />
          ) : (
            <MovieGrid movies={dynMovies as Movie[]} />
          )}
        </section>
      )}
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={
      <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:14, padding:"100px 0" }}>
        <Spinner size={40} />
        <p style={{ fontSize:".82rem", color:"var(--muted)" }}>Loading…</p>
      </div>
    }>
      <HomeContent />
    </Suspense>
  );
}
