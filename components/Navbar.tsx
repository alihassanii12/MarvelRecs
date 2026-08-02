"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { moviesApi, recommendApi, Movie, RecommendResult } from "@/lib/api";
import Image from "next/image";

const FALLBACK = "https://placehold.co/36x52/1c1c1c/555?text=?";

const SearchIcon = () => (
  <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <circle cx={11} cy={11} r={8}/><line x1={21} y1={21} x2={16.65} y2={16.65}/>
  </svg>
);
const CloseIcon = () => (
  <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round">
    <line x1={18} y1={6} x2={6} y2={18}/><line x1={6} y1={6} x2={18} y2={18}/>
  </svg>
);
const MenuIcon = () => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
    <line x1={3} y1={6} x2={21} y2={6}/><line x1={3} y1={12} x2={21} y2={12}/><line x1={3} y1={18} x2={21} y2={18}/>
  </svg>
);
const SparkIcon = () => (
  <svg width={13} height={13} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2l2.4 7.2H22l-6.2 4.5 2.4 7.3L12 17l-6.2 4 2.4-7.3L2 9.2h7.6z"/>
  </svg>
);
const HomeIcon = () => (
  <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 9.5L12 3l9 6.5V20a1 1 0 01-1 1H5a1 1 0 01-1-1z"/><polyline points="9 21 9 12 15 12 15 21"/>
  </svg>
);
const UserIcon = () => (
  <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx={12} cy={7} r={4}/>
  </svg>
);

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const pathname = usePathname();
  const router   = useRouter();

  // search state
  const [query,       setQuery]       = useState("");
  const [suggestions, setSuggestions] = useState<Movie[]>([]);
  const [aiResults,   setAiResults]   = useState<RecommendResult[]>([]);
  const [dropOpen,    setDropOpen]    = useState(false);
  const [aiLoading,   setAiLoading]   = useState(false);
  const [mode,        setMode]        = useState<"search"|"ai">("search");
  // mobile: show expanded search bar
  const [mobileSearch, setMobileSearch] = useState(false);
  // mobile menu
  const [mobileMenu,   setMobileMenu]   = useState(false);

  const wrapRef  = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounce = useRef<ReturnType<typeof setTimeout>>(null!);

  // close dropdown on outside click
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setDropOpen(false);
      }
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  // close everything on route change
  useEffect(() => {
    setDropOpen(false); setMobileSearch(false); setMobileMenu(false);
    setQuery(""); setSuggestions([]); setAiResults([]);
  }, [pathname]);

  const suggest = useCallback((q: string) => {
    clearTimeout(debounce.current);
    if (!q.trim()) { setSuggestions([]); return; }
    debounce.current = setTimeout(async () => {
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
    if (val.trim()) setDropOpen(true);
    else setDropOpen(false);
  }

  function onClear() {
    setQuery(""); setSuggestions([]); setAiResults([]);
    setDropOpen(false);
    inputRef.current?.focus();
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    if (mode === "search") {
      router.push(`/?search=${encodeURIComponent(query.trim())}`);
      setDropOpen(false); setMobileSearch(false);
    } else {
      setAiLoading(true); setSuggestions([]); setDropOpen(true);
      try {
        const data = await recommendApi.query(query.trim(), 8);
        setAiResults(data);
      } catch { /* silent */ }
      finally { setAiLoading(false); }
    }
  }

  function go(id: number) {
    router.push(`/movies/${id}`);
    setDropOpen(false); setMobileSearch(false); setQuery("");
  }

  const showDrop = dropOpen && query.trim().length > 0;
  const hasSugg  = suggestions.length > 0;
  const hasAI    = aiResults.length > 0;
  const isActive = (href: string) => href === "/" ? pathname === "/" : pathname.startsWith(href);

  const NAV_LINKS = [
    { href: "/",       label: "Home",    Icon: HomeIcon },
    ...(isAuthenticated ? [{ href: "/profile", label: "Profile", Icon: UserIcon }] : []),
  ];

  // Shared search form (used in desktop bar & mobile expanded bar)
  const SearchForm = ({ autoFocus = false }: { autoFocus?: boolean }) => (
    <div ref={wrapRef} style={{ position: "relative", width: "100%" }}>
      <form onSubmit={onSubmit}>
        <div style={{
          display: "flex", alignItems: "center", height: 42,
          background: "var(--surface2)",
          border: `1px solid ${dropOpen ? "var(--accent)" : "var(--border)"}`,
          borderRadius: showDrop ? "10px 10px 0 0" : 10,
          overflow: "hidden", transition: "border-color .18s",
        }}>
          {/* mode toggle */}
          <div style={{ display: "flex", flexShrink: 0, borderRight: "1px solid var(--border)" }}>
            {(["search","ai"] as const).map(m => (
              <button key={m} type="button"
                onClick={() => { setMode(m); setSuggestions([]); setAiResults([]); inputRef.current?.focus(); }}
                title={m === "search" ? "Search by title" : "AI — describe a movie"}
                style={{
                  height: 42, width: 38, border: "none", cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  background: mode === m ? "var(--accentbg)" : "transparent",
                  color:      mode === m ? "var(--accent)"   : "var(--muted)",
                  transition: "all .15s",
                  borderRight: m === "search" ? "1px solid var(--border)" : "none",
                }}
              >
                {m === "search" ? <SearchIcon /> : <SparkIcon />}
              </button>
            ))}
          </div>
          {/* input */}
          <input ref={inputRef} value={query} autoFocus={autoFocus}
            onChange={e => onType(e.target.value)}
            onFocus={() => { if (query.trim()) setDropOpen(true); }}
            placeholder={mode === "search" ? "Search title, actor, plot…" : "Describe a movie…"}
            style={{
              flex: 1, height: 42, padding: "0 10px",
              background: "transparent", border: "none", outline: "none",
              color: "var(--text)", fontSize: ".875rem",
            }}
          />
          {/* clear */}
          {query && (
            <button type="button" onClick={onClear}
              style={{ height: 42, width: 34, flexShrink: 0, background: "none", border: "none", color: "var(--muted)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <CloseIcon />
            </button>
          )}
          {/* submit */}
          <button type="submit" disabled={!query.trim() || aiLoading}
            style={{
              height: 42, padding: "0 14px", flexShrink: 0,
              background: "var(--accent)", color: "#fff",
              border: "none", cursor: "pointer",
              fontWeight: 700, fontSize: ".82rem",
              opacity: (!query.trim() || aiLoading) ? .45 : 1,
              transition: "opacity .15s, background .15s",
            }}
            onMouseEnter={e => { if (query.trim() && !aiLoading) (e.currentTarget as HTMLElement).style.background = "var(--accent2)"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "var(--accent)"; }}
          >
            {aiLoading
              ? <span style={{ width: 13, height: 13, borderRadius: "50%", border: "2px solid rgba(255,255,255,.3)", borderTopColor: "#fff", animation: "spin .7s linear infinite", display: "inline-block" }} />
              : <SearchIcon />
            }
          </button>
        </div>
      </form>

      {/* Dropdown */}
      {showDrop && (hasSugg || hasAI || aiLoading) && (
        <div style={{
          position: "absolute", top: "100%", left: 0, right: 0,
          background: "var(--surface)", border: "1px solid var(--accent)", borderTop: "none",
          borderRadius: "0 0 12px 12px", boxShadow: "0 16px 48px rgba(0,0,0,.85)",
          zIndex: 400, maxHeight: 400, overflowY: "auto",
        }} className="animate-fade-in">
          {aiLoading && (
            <div style={{ padding: "12px 14px", display: "flex", alignItems: "center", gap: 8, color: "var(--muted)", fontSize: ".82rem" }}>
              <span style={{ width: 13, height: 13, borderRadius: "50%", border: "2px solid var(--border2)", borderTopColor: "var(--accent)", animation: "spin .7s linear infinite", display: "inline-block" }} />
              Finding AI matches…
            </div>
          )}
          {hasSugg && !aiLoading && suggestions.map((m, i) => (
            <button key={m.id} type="button" onClick={() => go(m.id)}
              style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "9px 14px", background: "none", border: "none", borderTop: i > 0 ? "1px solid var(--border)" : "none", cursor: "pointer", textAlign: "left", transition: "background .1s" }}
              onMouseEnter={e => (e.currentTarget.style.background = "var(--surface2)")}
              onMouseLeave={e => (e.currentTarget.style.background = "none")}
            >
              <div style={{ position: "relative", width: 30, height: 44, borderRadius: 5, overflow: "hidden", flexShrink: 0, background: "var(--surface2)" }}>
                <Image src={m.poster_url || FALLBACK} alt={m.title} fill style={{ objectFit: "cover" }} unoptimized />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: ".875rem", fontWeight: 600, color: "var(--text)" }} className="clamp-1">{m.title}</p>
                <p style={{ fontSize: ".7rem", color: "var(--muted)", marginTop: 2 }}>
                  {m.year ?? "—"} · {m.type ?? "Movie"}{m.universe ? ` · ${m.universe}` : ""}
                </p>
              </div>
              {m.imdb_rating && <span style={{ fontSize: ".7rem", fontWeight: 700, color: "#f5c518", flexShrink: 0 }}>★ {m.imdb_rating}</span>}
            </button>
          ))}
          {!aiLoading && mode === "search" && !hasSugg && query.trim() && (
            <div style={{ padding: "12px 14px", color: "var(--muted)", fontSize: ".82rem" }}>No results for &ldquo;{query}&rdquo;</div>
          )}
          {hasAI && !aiLoading && (
            <>
              <div style={{ padding: "8px 14px 6px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 6 }}>
                <SparkIcon /><span style={{ fontSize: ".65rem", fontWeight: 700, color: "var(--accent)", letterSpacing: ".06em", textTransform: "uppercase" }}>AI Matches</span>
              </div>
              {aiResults.map((r, i) => (
                <button key={r.movie.id} type="button" onClick={() => go(r.movie.id)}
                  style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "9px 14px", background: "none", border: "none", borderTop: i > 0 ? "1px solid var(--border)" : "none", cursor: "pointer", textAlign: "left", transition: "background .1s" }}
                  onMouseEnter={e => (e.currentTarget.style.background = "var(--surface2)")}
                  onMouseLeave={e => (e.currentTarget.style.background = "none")}
                >
                  <div style={{ position: "relative", width: 30, height: 44, borderRadius: 5, overflow: "hidden", flexShrink: 0, background: "var(--surface2)" }}>
                    <Image src={r.movie.poster_url || FALLBACK} alt={r.movie.title} fill style={{ objectFit: "cover" }} unoptimized />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: ".875rem", fontWeight: 600, color: "var(--text)" }} className="clamp-1">{r.movie.title}</p>
                    <p style={{ fontSize: ".7rem", color: "var(--muted)", marginTop: 2 }}>{r.movie.year ?? "—"} · {r.movie.genre?.split(",")[0].trim()}</p>
                  </div>
                  <span style={{ flexShrink: 0, padding: "2px 8px", borderRadius: 99, fontSize: ".62rem", fontWeight: 700, background: "var(--accentbg)", color: "var(--accent)", border: "1px solid var(--accentbdr)" }}>
                    {Math.round(r.score * 100)}%
                  </span>
                </button>
              ))}
              <button type="button" onClick={() => { router.push(`/?aiquery=${encodeURIComponent(query)}`); setDropOpen(false); setMobileSearch(false); }}
                style={{ width: "100%", padding: "10px 14px", background: "var(--accentbg)", border: "none", borderTop: "1px solid var(--border)", color: "var(--accent)", fontSize: ".8rem", fontWeight: 700, cursor: "pointer", textAlign: "center" }}>
                See all results →
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );

  return (
    <>
      <header style={{
        position: "sticky", top: 0, zIndex: 200,
        background: "rgba(10,10,10,0.94)",
        backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)",
        borderBottom: "1px solid var(--border)",
      }}>
        {/* ── Main bar ── */}
        <div style={{ maxWidth: 1280, margin: "0 auto", padding: "0 20px", height: 62, display: "flex", alignItems: "center", gap: 16 }}>

          {/* Logo */}
          <Link href="/" style={{ textDecoration: "none", flexShrink: 0 }}>
            <span style={{ fontWeight: 800, fontSize: "1.05rem", color: "var(--text)", letterSpacing: "-.3px" }}>
              MarvelRecs
            </span>
          </Link>

          {/* Desktop: full search bar */}
          <div className="nav-search-desktop" style={{ flex: 1, minWidth: 0, maxWidth: 560 }}>
            <SearchForm />
          </div>

          {/* Desktop: nav + auth */}
          <nav className="nav-desktop" style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
            {NAV_LINKS.map(({ href, label, Icon }) => (
              <Link key={href} href={href} style={{
                display: "flex", alignItems: "center", gap: 5,
                padding: "6px 12px", borderRadius: 8, textDecoration: "none",
                fontSize: ".85rem", fontWeight: 500,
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

          <div className="nav-desktop" style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
            {isAuthenticated ? (
              <>
                <span style={{ fontSize: ".78rem", color: "var(--muted)", maxWidth: 90, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user?.username}</span>
                <button onClick={() => { logout(); router.push("/"); }} className="btn btn-ghost" style={{ height: 34, padding: "0 12px", fontSize: ".78rem" }}>Log out</button>
              </>
            ) : (
              <>
                <Link href="/login" style={{ fontSize: ".85rem", color: "var(--muted)", textDecoration: "none", fontWeight: 500 }}>Log in</Link>
                <Link href="/register" className="btn btn-primary" style={{ height: 34, padding: "0 14px", fontSize: ".8rem", borderRadius: 8, textDecoration: "none" }}>Sign up</Link>
              </>
            )}
          </div>

          {/* Mobile: search icon + hamburger */}
          <div className="nav-mobile-actions" style={{ display: "flex", alignItems: "center", gap: 6, marginLeft: "auto" }}>
            {/* Search icon — opens expanded search bar */}
            <button
              onClick={() => { setMobileSearch(v => !v); setMobileMenu(false); }}
              style={{
                width: 38, height: 38, borderRadius: 9,
                background: mobileSearch ? "var(--accentbg)" : "var(--surface2)",
                border: `1px solid ${mobileSearch ? "var(--accent)" : "var(--border)"}`,
                color: mobileSearch ? "var(--accent)" : "var(--muted)",
                cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                transition: "all .15s", flexShrink: 0,
              }}
              aria-label="Search"
            >
              {mobileSearch ? <CloseIcon /> : <SearchIcon />}
            </button>
            {/* Hamburger */}
            <button
              onClick={() => { setMobileMenu(v => !v); setMobileSearch(false); }}
              style={{ background: "none", border: "none", color: "var(--muted)", cursor: "pointer", padding: 4, display: "flex", alignItems: "center", flexShrink: 0 }}
              aria-label="Menu"
            >
              {mobileMenu ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>

        {/* ── Mobile expanded search bar ── */}
        {mobileSearch && (
          <div style={{ padding: "10px 16px 12px", borderTop: "1px solid var(--border)", background: "var(--surface)" }} className="animate-fade-in">
            <SearchForm autoFocus />
          </div>
        )}

        {/* ── Mobile menu ── */}
        {mobileMenu && (
          <div style={{ padding: "8px 16px 16px", borderTop: "1px solid var(--border)", background: "var(--surface)", display: "flex", flexDirection: "column", gap: 2 }} className="animate-fade-in">
            {NAV_LINKS.map(({ href, label, Icon }) => (
              <Link key={href} href={href} onClick={() => setMobileMenu(false)}
                style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 12px", borderRadius: 8, textDecoration: "none", fontSize: ".9rem", fontWeight: 500, color: isActive(href) ? "var(--text)" : "var(--muted)", background: isActive(href) ? "var(--surface2)" : "transparent" }}>
                <Icon />{label}
              </Link>
            ))}
            <div style={{ borderTop: "1px solid var(--border)", paddingTop: 10, marginTop: 4 }}>
              {isAuthenticated ? (
                <button onClick={() => { logout(); router.push("/"); setMobileMenu(false); }}
                  style={{ background: "none", border: "none", color: "var(--muted)", fontSize: ".875rem", cursor: "pointer" }}>
                  Log out ({user?.username})
                </button>
              ) : (
                <div style={{ display: "flex", gap: 8 }}>
                  <Link href="/login" onClick={() => setMobileMenu(false)} style={{ color: "var(--muted)", textDecoration: "none", fontSize: ".875rem", lineHeight: "32px" }}>Log in</Link>
                  <Link href="/register" onClick={() => setMobileMenu(false)} className="btn btn-primary" style={{ height: 32, padding: "0 14px", fontSize: ".8rem", borderRadius: 8, textDecoration: "none" }}>Sign up</Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @media (max-width: 680px) {
          .nav-desktop           { display: none !important; }
          .nav-search-desktop    { display: none !important; }
        }
        @media (min-width: 681px) {
          .nav-mobile-actions    { display: none !important; }
        }
      `}</style>
    </>
  );
}
