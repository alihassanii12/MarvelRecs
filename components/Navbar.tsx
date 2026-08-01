"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { moviesApi, recommendApi, Movie, RecommendResult } from "@/lib/api";
import Image from "next/image";

const POSTER_FALLBACK = "https://placehold.co/36x52/1c1c1c/555?text=?";

/* ── tiny SVG icons ─────────────────────────────────────────────── */
const SearchIcon = () => (
  <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <circle cx={11} cy={11} r={8} /><line x1={21} y1={21} x2={16.65} y2={16.65} />
  </svg>
);
const CloseIcon = () => (
  <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round">
    <line x1={18} y1={6} x2={6} y2={18} /><line x1={6} y1={6} x2={18} y2={18} />
  </svg>
);
const MenuIcon = () => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
    <line x1={3} y1={6}  x2={21} y2={6}  />
    <line x1={3} y1={12} x2={21} y2={12} />
    <line x1={3} y1={18} x2={21} y2={18} />
  </svg>
);
const SparkIcon = () => (
  <svg width={13} height={13} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2l2.4 7.2H22l-6.2 4.5 2.4 7.3L12 17l-6.2 4 2.4-7.3L2 9.2h7.6z" />
  </svg>
);
const HomeIcon = () => (
  <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 9.5L12 3l9 6.5V20a1 1 0 01-1 1H5a1 1 0 01-1-1z" /><polyline points="9 21 9 12 15 12 15 21" />
  </svg>
);
const UserIcon = () => (
  <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" /><circle cx={12} cy={7} r={4} />
  </svg>
);

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const pathname = usePathname();
  const router   = useRouter();

  /* ── search ── */
  const [query,       setQuery]       = useState("");
  const [suggestions, setSuggestions] = useState<Movie[]>([]);
  const [aiResults,   setAiResults]   = useState<RecommendResult[]>([]);
  const [open,        setOpen]        = useState(false);
  const [aiLoading,   setAiLoading]   = useState(false);
  const [mode,        setMode]        = useState<"search" | "ai">("search");

  const wrapRef   = useRef<HTMLDivElement>(null);
  const inputRef  = useRef<HTMLInputElement>(null);
  const debouncer = useRef<ReturnType<typeof setTimeout>>(null!);

  /* close dropdown on outside click */
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  /* close on route change */
  useEffect(() => {
    setOpen(false);
    setQuery("");
    setSuggestions([]);
    setAiResults([]);
  }, [pathname]);

  /* live title suggestions */
  const suggest = useCallback((q: string) => {
    clearTimeout(debouncer.current);
    if (!q.trim()) { setSuggestions([]); return; }
    debouncer.current = setTimeout(async () => {
      try {
        const d = await moviesApi.list({ search: q });
        setSuggestions(d.results.slice(0, 8));
      } catch { /* silent */ }
    }, 240);
  }, []);

  function onType(val: string) {
    setQuery(val);
    setAiResults([]);
    if (mode === "search") suggest(val);
    if (val.trim()) setOpen(true);
    else setOpen(false);
  }

  function onClear() {
    setQuery(""); setSuggestions([]); setAiResults([]);
    setOpen(false);
    inputRef.current?.focus();
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    if (mode === "search") {
      router.push(`/?search=${encodeURIComponent(query.trim())}`);
      setOpen(false);
    } else {
      setAiLoading(true); setSuggestions([]); setOpen(true);
      try {
        const data = await recommendApi.query(query.trim(), 8);
        setAiResults(data);
      } catch { /* silent */ }
      finally { setAiLoading(false); }
    }
  }

  function go(id: number) {
    router.push(`/movies/${id}`);
    setOpen(false); setQuery("");
  }

  const showDrop = open && query.trim().length > 0;
  const hasSugg  = suggestions.length > 0;
  const hasAI    = aiResults.length > 0;

  /* ── mobile ── */
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const NAV_LINKS = [
    { href: "/",       label: "Home",    Icon: HomeIcon },
    ...(isAuthenticated ? [{ href: "/profile", label: "Profile", Icon: UserIcon }] : []),
  ];

  return (
    <header style={{
      position: "sticky", top: 0, zIndex: 200,
      background: "rgba(10,10,10,0.94)",
      backdropFilter: "blur(20px)",
      WebkitBackdropFilter: "blur(20px)",
      borderBottom: "1px solid var(--border)",
    }}>
      {/* ══ Main row ══════════════════════════════════════════════ */}
      <div style={{
        maxWidth: 1280, margin: "0 auto",
        padding: "0 28px", height: 66,
        display: "flex", alignItems: "center", gap: 20,
      }}>

        {/* Logo */}
        <Link href="/" style={{ textDecoration: "none", flexShrink: 0 }}>
          <span style={{
            fontWeight: 800, fontSize: "1.1rem",
            color: "var(--text)", letterSpacing: "-.3px",
          }}>
            MarvelRecs
          </span>
        </Link>

        {/* ══ Search bar ════════════════════════════════════════ */}
        <div ref={wrapRef} style={{ flex: 1, minWidth: 0, maxWidth: 580, position: "relative" }}>
          <form onSubmit={onSubmit}>
            <div style={{
              display: "flex", alignItems: "center",
              height: 44,
              background: "var(--surface2)",
              border: `1px solid ${open ? "var(--accent)" : "var(--border)"}`,
              borderRadius: showDrop ? "12px 12px 0 0" : 12,
              overflow: "hidden",
              transition: "border-color .18s",
            }}>
              {/* mode toggle */}
              <div style={{
                display: "flex", flexShrink: 0,
                borderRight: "1px solid var(--border)",
              }}>
                {(["search", "ai"] as const).map(m => (
                  <button key={m} type="button"
                    onClick={() => {
                      setMode(m);
                      setSuggestions([]); setAiResults([]);
                      inputRef.current?.focus();
                    }}
                    title={m === "search" ? "Search by title" : "AI — describe a movie"}
                    style={{
                      height: 44, width: 42, border: "none", cursor: "pointer",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      background: mode === m ? "var(--accentbg)" : "transparent",
                      color: mode === m ? "var(--accent)" : "var(--muted)",
                      transition: "all .15s",
                      borderRight: m === "search" ? "1px solid var(--border)" : "none",
                    }}
                  >
                    {m === "search" ? <SearchIcon /> : <SparkIcon />}
                  </button>
                ))}
              </div>

              {/* input */}
              <input
                ref={inputRef}
                value={query}
                onChange={e => onType(e.target.value)}
                onFocus={() => { if (query.trim()) setOpen(true); }}
                placeholder={mode === "search" ? "Search title, actor, plot…" : "Describe a movie…"}
                style={{
                  flex: 1, height: 44, padding: "0 12px",
                  background: "transparent", border: "none", outline: "none",
                  color: "var(--text)", fontSize: ".9rem",
                }}
              />

              {/* clear */}
              {query && (
                <button type="button" onClick={onClear}
                  style={{
                    height: 44, width: 38, flexShrink: 0,
                    background: "none", border: "none",
                    color: "var(--muted)", cursor: "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                  <CloseIcon />
                </button>
              )}

              {/* submit */}
              <button type="submit" disabled={!query.trim() || aiLoading}
                style={{
                  height: 44, padding: "0 16px", flexShrink: 0,
                  background: "var(--accent)", color: "#fff",
                  border: "none", cursor: "pointer",
                  fontWeight: 700, fontSize: ".85rem",
                  letterSpacing: ".01em",
                  opacity: (!query.trim() || aiLoading) ? .45 : 1,
                  transition: "opacity .15s, background .15s",
                }}
                onMouseEnter={e => { if (query.trim() && !aiLoading) (e.currentTarget as HTMLElement).style.background = "var(--accent2)"; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "var(--accent)"; }}
              >
                {aiLoading
                  ? <span style={{ width: 14, height: 14, borderRadius: "50%", border: "2px solid rgba(255,255,255,.3)", borderTopColor: "#fff", animation: "spin .7s linear infinite", display: "inline-block" }} />
                  : <><span className="nav-search-label">Search</span><SearchIcon /></>
                }
              </button>
            </div>
          </form>

          {/* ── Dropdown ── */}
          {showDrop && (hasSugg || hasAI || aiLoading) && (
            <div style={{
              position: "absolute", top: "100%", left: 0, right: 0,
              background: "var(--surface)",
              border: "1px solid var(--accent)", borderTop: "none",
              borderRadius: "0 0 12px 12px",
              boxShadow: "0 16px 48px rgba(0,0,0,.8)",
              zIndex: 300,
              maxHeight: 420, overflowY: "auto",
            }} className="animate-fade-in">

              {/* ai loading */}
              {aiLoading && (
                <div style={{ padding: "12px 14px", display: "flex", alignItems: "center", gap: 10, color: "var(--muted)", fontSize: ".82rem" }}>
                  <span style={{ width: 14, height: 14, borderRadius: "50%", border: "2px solid var(--border2)", borderTopColor: "var(--accent)", animation: "spin .7s linear infinite", display: "inline-block", flexShrink: 0 }} />
                  Finding AI matches…
                </div>
              )}

              {/* search suggestions */}
              {hasSugg && !aiLoading && suggestions.map((m, i) => (
                <button key={m.id} type="button" onClick={() => go(m.id)}
                  style={{
                    width: "100%", display: "flex", alignItems: "center", gap: 10,
                    padding: "9px 14px", background: "none", border: "none",
                    borderTop: i > 0 ? "1px solid var(--border)" : "none",
                    cursor: "pointer", textAlign: "left",
                    transition: "background .1s",
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = "var(--surface2)")}
                  onMouseLeave={e => (e.currentTarget.style.background = "none")}
                >
                  <div style={{ position: "relative", width: 32, height: 47, borderRadius: 5, overflow: "hidden", flexShrink: 0, background: "var(--surface2)" }}>
                    <Image src={m.poster_url || POSTER_FALLBACK} alt={m.title} fill style={{ objectFit: "cover" }} unoptimized />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: ".875rem", fontWeight: 600, color: "var(--text)" }} className="clamp-1">{m.title}</p>
                    <p style={{ fontSize: ".72rem", color: "var(--muted)", marginTop: 2 }}>
                      {m.year ?? "—"} · {m.type ?? "Movie"}{m.universe ? ` · ${m.universe}` : ""}
                    </p>
                  </div>
                  {m.imdb_rating && (
                    <span style={{ fontSize: ".72rem", fontWeight: 700, color: "#f5c518", flexShrink: 0 }}>
                      ★ {m.imdb_rating}
                    </span>
                  )}
                </button>
              ))}

              {/* no results */}
              {!aiLoading && mode === "search" && !hasSugg && query.trim() && (
                <div style={{ padding: "12px 14px", color: "var(--muted)", fontSize: ".82rem" }}>
                  No results for &ldquo;{query}&rdquo;
                </div>
              )}

              {/* AI results */}
              {hasAI && !aiLoading && (
                <>
                  <div style={{ padding: "8px 14px 6px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 6 }}>
                    <SparkIcon />
                    <span style={{ fontSize: ".68rem", fontWeight: 700, color: "var(--accent)", letterSpacing: ".06em", textTransform: "uppercase" }}>
                      AI Matches
                    </span>
                  </div>
                  {aiResults.map((r, i) => (
                    <button key={r.movie.id} type="button" onClick={() => go(r.movie.id)}
                      style={{
                        width: "100%", display: "flex", alignItems: "center", gap: 10,
                        padding: "9px 14px", background: "none", border: "none",
                        borderTop: i > 0 ? "1px solid var(--border)" : "none",
                        cursor: "pointer", textAlign: "left", transition: "background .1s",
                      }}
                      onMouseEnter={e => (e.currentTarget.style.background = "var(--surface2)")}
                      onMouseLeave={e => (e.currentTarget.style.background = "none")}
                    >
                      <div style={{ position: "relative", width: 32, height: 47, borderRadius: 5, overflow: "hidden", flexShrink: 0, background: "var(--surface2)" }}>
                        <Image src={r.movie.poster_url || POSTER_FALLBACK} alt={r.movie.title} fill style={{ objectFit: "cover" }} unoptimized />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontSize: ".875rem", fontWeight: 600, color: "var(--text)" }} className="clamp-1">{r.movie.title}</p>
                        <p style={{ fontSize: ".72rem", color: "var(--muted)", marginTop: 2 }}>
                          {r.movie.year ?? "—"} · {r.movie.genre?.split(",")[0].trim()}
                        </p>
                      </div>
                      <span style={{
                        flexShrink: 0, padding: "2px 8px", borderRadius: 99, fontSize: ".65rem", fontWeight: 700,
                        background: "var(--accentbg)", color: "var(--accent)", border: "1px solid var(--accentbdr)",
                      }}>
                        {Math.round(r.score * 100)}%
                      </span>
                    </button>
                  ))}
                  <button type="button"
                    onClick={() => { router.push(`/?aiquery=${encodeURIComponent(query)}`); setOpen(false); }}
                    style={{
                      width: "100%", padding: "10px 14px",
                      background: "var(--accentbg)", border: "none",
                      borderTop: "1px solid var(--border)",
                      color: "var(--accent)", fontSize: ".8rem", fontWeight: 700,
                      cursor: "pointer", textAlign: "center",
                    }}>
                    See all results →
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* ══ Desktop nav links ════════════════════════════════ */}
        <nav style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }} className="nav-desktop">
          {NAV_LINKS.map(({ href, label, Icon }) => (
            <Link key={href} href={href} style={{
              display: "flex", alignItems: "center", gap: 6,
              padding: "7px 14px", borderRadius: 9, textDecoration: "none",
              fontSize: ".875rem", fontWeight: 500,
              color: isActive(href) ? "var(--text)" : "var(--muted)",
              background: isActive(href) ? "var(--surface2)" : "transparent",
              transition: "all .15s",
            }}
              onMouseEnter={e => { if (!isActive(href)) (e.currentTarget as HTMLElement).style.color = "var(--text)"; }}
              onMouseLeave={e => { if (!isActive(href)) (e.currentTarget as HTMLElement).style.color = "var(--muted)"; }}
            >
              <Icon />{label}
            </Link>
          ))}
        </nav>

        {/* ══ Auth ════════════════════════════════════════════ */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }} className="nav-desktop">
          {isAuthenticated ? (
            <>
              <span style={{ fontSize: ".82rem", color: "var(--muted)", maxWidth: 100, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {user?.username}
              </span>
              <button onClick={() => { logout(); router.push("/"); }} className="btn btn-ghost"
                style={{ height: 36, padding: "0 14px", fontSize: ".82rem" }}>
                Log out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" style={{ fontSize: ".875rem", color: "var(--muted)", textDecoration: "none", fontWeight: 500, padding: "0 4px" }}>
                Log in
              </Link>
              <Link href="/register" className="btn btn-primary"
                style={{ height: 36, padding: "0 16px", fontSize: ".82rem", borderRadius: 9, textDecoration: "none" }}>
                Sign up
              </Link>
            </>
          )}
        </div>

        {/* ══ Mobile hamburger ══════════════════════════════= */}
        <button onClick={() => setMobileOpen(v => !v)} className="nav-mobile-btn"
          style={{ background: "none", border: "none", color: "var(--muted)", cursor: "pointer", padding: 4, flexShrink: 0, display: "flex", alignItems: "center" }}>
          {mobileOpen
            ? <CloseIcon />
            : <MenuIcon />
          }
        </button>
      </div>

      {/* ══ Mobile menu ══════════════════════════════════════════ */}
      {mobileOpen && (
        <div style={{
          borderTop: "1px solid var(--border)",
          background: "var(--surface)",
          padding: "8px 16px 14px",
          display: "flex", flexDirection: "column", gap: 2,
        }} className="animate-fade-in">
          {NAV_LINKS.map(({ href, label, Icon }) => (
            <Link key={href} href={href}
              onClick={() => setMobileOpen(false)}
              style={{
                display: "flex", alignItems: "center", gap: 8,
                padding: "10px 12px", borderRadius: 8, textDecoration: "none",
                fontSize: ".9rem", fontWeight: 500,
                color: isActive(href) ? "var(--text)" : "var(--muted)",
                background: isActive(href) ? "var(--surface2)" : "transparent",
              }}>
              <Icon />{label}
            </Link>
          ))}
          <div style={{ borderTop: "1px solid var(--border)", paddingTop: 10, marginTop: 4 }}>
            {isAuthenticated ? (
              <button onClick={() => { logout(); router.push("/"); setMobileOpen(false); }}
                style={{ background: "none", border: "none", color: "var(--muted)", fontSize: ".875rem", cursor: "pointer" }}>
                Log out ({user?.username})
              </button>
            ) : (
              <div style={{ display: "flex", gap: 8 }}>
                <Link href="/login" onClick={() => setMobileOpen(false)}
                  style={{ color: "var(--muted)", textDecoration: "none", fontSize: ".875rem", lineHeight: "32px" }}>Log in</Link>
                <Link href="/register" onClick={() => setMobileOpen(false)} className="btn btn-primary"
                  style={{ height: 32, padding: "0 14px", fontSize: ".78rem", borderRadius: 8, textDecoration: "none" }}>
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @media (max-width: 680px) {
          .nav-desktop    { display: none !important; }
          .nav-search-label { display: none !important; }
        }
        @media (min-width: 681px) {
          .nav-mobile-btn { display: none !important; }
        }
      `}</style>
    </header>
  );
}
