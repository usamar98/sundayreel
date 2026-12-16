"use client";
import { useState, useEffect } from "react";
import { api } from "@/lib/client";
import { Logo } from "../ui";
export default function Resume() {
  const [message, set] = useState("");
  const [active, ready] = useState(false);
  useEffect(() => {
    ready(true);
  }, []);
  async function verify() {
    ready(false);
    try {
      const parts = new URLSearchParams(location.hash.slice(1));
      await api("verify", {
        secret:
          parts.get("request") ||
          new URLSearchParams(location.search).get("request") ||
          location.hash.slice(1),
        otp: parts.get("token_hash"),
      });
      location.replace("/studio#review");
    } catch (e) {
      ready(true);
      set((e as Error).message);
    }
  }
  return (
    <main className="wrap section narrow">
      <Logo />
      <h2 className="mt-16">Your film is waiting.</h2>
      <button className="btn" disabled={!active} onClick={verify}>
        Confirm email and open film
      </button>
      {message && (
        <p role="alert">
          {message} <a href="/studio#resume">Request another link</a>
        </p>
      )}
    </main>
  );
}
