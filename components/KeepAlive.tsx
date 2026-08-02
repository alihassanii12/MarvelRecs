"use client";
import { useEffect } from "react";

// Pings the backend every 9 minutes to prevent Render free-tier sleep
export default function KeepAlive() {
  useEffect(() => {
    // Ping immediately on first load
    fetch("/api/keepalive").catch(() => {});

    // Then every 9 minutes
    const id = setInterval(() => {
      fetch("/api/keepalive").catch(() => {});
    }, 9 * 60 * 1000);

    return () => clearInterval(id);
  }, []);

  return null;
}
