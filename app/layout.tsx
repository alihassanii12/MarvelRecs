import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import Navbar from "@/components/Navbar";
import KeepAlive from "@/components/KeepAlive";
import { GoogleOAuthProvider } from "@react-oauth/google";

export const metadata: Metadata = {
  title: "MarvelRecs — AI-Powered Marvel Recommendations",
  description: "Discover Marvel movies and series with AI-powered recommendations.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" style={{ height: "100%", background: "#0a0a0a" }}>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body style={{ minHeight: "100%", display: "flex", flexDirection: "column", background: "var(--bg)" }}>
        <GoogleOAuthProvider clientId="653456529386-49ah7eb18n82f2uqvvihe0ctjhmrsbpa.apps.googleusercontent.com">
          <AuthProvider>
            <KeepAlive />
            <Navbar />
            <main style={{ flex: 1 }}>{children}</main>
            <footer style={{
              borderTop: "1px solid var(--border)",
              background: "var(--surface)",
              padding: "16px var(--px)",
              textAlign: "center",
              fontSize: ".73rem",
              color: "var(--muted)",
              letterSpacing: ".02em",
            }}>
              © {new Date().getFullYear()} MarvelRecs
            </footer>
          </AuthProvider>
        </GoogleOAuthProvider>
      </body>
    </html>
  );
}
