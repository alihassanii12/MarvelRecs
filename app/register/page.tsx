"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import Spinner from "@/components/Spinner";

const GOOGLE_CLIENT_ID = "653456529386-49ah7eb18n82f2uqvvihe0ctjhmrsbpa.apps.googleusercontent.com";

export default function RegisterPage() {
  const router = useRouter();
  const { register, googleLogin, isAuthenticated, loading: authLoading } = useAuth();

  const [email,    setEmail]    = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm,  setConfirm]  = useState("");
  const [error,    setError]    = useState("");
  const [loading,  setLoading]  = useState(false);
  const [gLoading, setGLoading] = useState(false);
  const gBtnRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!authLoading && isAuthenticated) router.replace("/");
  }, [isAuthenticated, authLoading, router]);

  /* ── Mount Google Sign-In button ── */
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => {
      const g = (window as unknown as WindowWithGoogle).google;
      if (!g) return;
      g.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (res: { credential: string }) => {
          setGLoading(true); setError("");
          try {
            await googleLogin(res.credential);
            router.push("/");
          } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Google sign-up failed.");
          } finally { setGLoading(false); }
        },
      });
      g.accounts.id.renderButton(gBtnRef.current, {
        theme: "outline", size: "large",
        text: "signup_with", width: 344,
      });
    };
    document.head.appendChild(script);
    return () => { document.head.removeChild(script); };
  }, [googleLogin, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!email || !username || !password) { setError("All fields are required."); return; }
    if (password.length < 8) { setError("Password must be at least 8 characters."); return; }
    if (password !== confirm) { setError("Passwords do not match."); return; }
    setLoading(true);
    try {
      await register(email, username, password);
      router.push("/");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally { setLoading(false); }
  }

  return (
    <div style={{ minHeight:"calc(100vh - 120px)", display:"flex", alignItems:"center", justifyContent:"center", padding:"20px" }}>
      <div style={{ width:"100%", maxWidth:400 }} className="animate-fade-up">

        {/* Logo */}
        <div style={{ textAlign:"center", marginBottom:28 }}>
          <div style={{
            width:44, height:44, borderRadius:12, background:"var(--accent)",
            display:"inline-flex", alignItems:"center", justifyContent:"center",
            fontSize:20, fontWeight:800, color:"#fff", marginBottom:12,
          }}>M</div>
          <h1 style={{ fontSize:"1.4rem", fontWeight:800, color:"var(--text)", letterSpacing:"-.03em", marginBottom:4 }}>
            Create account
          </h1>
          <p style={{ fontSize:".85rem", color:"var(--muted)" }}>Join MarvelRecs and track your Marvel journey</p>
        </div>

        {/* Card */}
        <div className="card" style={{ padding:"28px 28px 24px" }}>
          {error && (
            <div style={{ marginBottom:16, padding:"10px 14px", background:"#2a1010", border:"1px solid #6a3030", borderRadius:8, fontSize:".82rem", color:"#ff8888" }}>
              {error}
            </div>
          )}

          {/* Google button */}
          <div style={{ display:"flex", justifyContent:"center", minHeight:44, alignItems:"center" }}>
            {gLoading
              ? <div style={{ display:"flex", alignItems:"center", gap:8, color:"var(--muted)", fontSize:".85rem" }}>
                  <Spinner size={18} /> Signing up with Google…
                </div>
              : <div ref={gBtnRef} />
            }
          </div>

          {/* Divider */}
          <div style={{ display:"flex", alignItems:"center", gap:10, margin:"18px 0" }}>
            <div style={{ flex:1, height:1, background:"var(--border)" }} />
            <span style={{ fontSize:".72rem", color:"var(--muted)" }}>or sign up with email</span>
            <div style={{ flex:1, height:1, background:"var(--border)" }} />
          </div>

          <form onSubmit={handleSubmit} style={{ display:"flex", flexDirection:"column", gap:14 }}>
            <Field label="Email">
              <input className="input" type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com" autoComplete="email" />
            </Field>
            <Field label="Username">
              <input className="input" type="text" value={username} onChange={e => setUsername(e.target.value)}
                placeholder="marvelfan123" autoComplete="username" />
            </Field>
            <Field label="Password">
              <input className="input" type="password" value={password} onChange={e => setPassword(e.target.value)}
                placeholder="Min. 8 characters" autoComplete="new-password" />
            </Field>
            <Field label="Confirm Password">
              <input className="input" type="password" value={confirm} onChange={e => setConfirm(e.target.value)}
                placeholder="••••••••" autoComplete="new-password" />
            </Field>
            <button type="submit" disabled={loading} className="btn btn-primary" style={{ marginTop:4 }}>
              {loading ? <><Spinner size={16} /> Creating account…</> : "Create account"}
            </button>
          </form>
        </div>

        <p style={{ textAlign:"center", marginTop:16, fontSize:".84rem", color:"var(--muted)" }}>
          Already have an account?{" "}
          <Link href="/login" style={{ color:"var(--accent)", textDecoration:"none", fontWeight:600 }}>Log in</Link>
        </p>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={{ display:"block", fontSize:".8rem", fontWeight:600, color:"var(--muted)", marginBottom:6, letterSpacing:".02em" }}>
        {label}
      </label>
      {children}
    </div>
  );
}

interface WindowWithGoogle extends Window {
  google?: {
    accounts: {
      id: {
        initialize: (config: object) => void;
        renderButton: (el: HTMLElement | null, config: object) => void;
      };
    };
  };
}
