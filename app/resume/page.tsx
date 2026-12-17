"use client";
import { LanguageSwitch, useLocale } from "../locale";
import { useState, useEffect } from "react";
import { api } from "@/lib/client";
import { Logo } from "../ui";
export default function Resume() {
  const { t, href } = useLocale();
  const [message, set] = useState("");
  const [active, ready] = useState(false);
  useEffect(() => {
    ready(true);
  }, []);
  async function verify() {
    ready(false);
    try {
      const parts = new URLSearchParams(location.hash.slice(1));
      const result = await api<{ adminTest?: boolean }>("verify", {
        secret:
          parts.get("request") ||
          new URLSearchParams(location.search).get("request") ||
          location.hash.slice(1),
        otp: parts.get("token_hash"),
      });
      location.replace(
        href(result.adminTest ? "/studio?admin=1" : "/studio#review"),
      );
    } catch (e) {
      ready(true);
      set((e as Error).message);
    }
  }
  return (
    <main className="wrap section narrow">
      <div className="row">
        <Logo />
        <LanguageSwitch />
      </div>
      <h2 className="mt-16">{t("Your film is waiting.")}</h2>
      <button className="btn" disabled={!active} onClick={verify}>
        {t("Confirm email and open film")}
      </button>
      {message && (
        <p role="alert">
          {message}{" "}
          <a href={href("/studio#resume")}>{t("Request another link")}</a>
        </p>
      )}
    </main>
  );
}
