"use client";
import { useLocale } from "./locale";
import { ArrowRight } from "lucide-react";
import { brand } from "@/lib/catalog";
export function Sun() {
  return (
    <svg
      className="sun"
      aria-hidden="true"
      viewBox="0 0 50 38"
      fill="currentColor"
    >
      <g stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
        {Array.from({ length: 15 }, (_, i) => (
          <path
            key={i}
            d="M25 2v8"
            transform={"rotate(" + (i - 7) * 12 + " 25 24)"}
          />
        ))}
        <path d="M2 26h46M8 31h34M16 36h18" />
      </g>
      <path d="M13 24a12 12 0 0 1 24 0" />
    </svg>
  );
}
export function Logo() {
  const { href } = useLocale();
  return (
    <a className="brand" href={href("/")}>
      <Sun />
      {brand}
    </a>
  );
}
export function Start({
  path = "/studio",
  label = "Preview my film free",
}: {
  path?: string;
  label?: string;
}) {
  const { t, href } = useLocale();
  return (
    <a className="btn" href={href(path)}>
      {t(label)}
      <ArrowRight size={19} />
    </a>
  );
}
