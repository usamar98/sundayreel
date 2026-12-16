"use client";
import { useEffect, useState, useRef } from "react";
import {
  Play,
  Pause,
  Maximize,
  Volume2,
  VolumeX,
  Menu,
  X,
  FolderOpen,
  ArrowUpRight,
} from "lucide-react";
import { campaigns, sampleTitle, clock, samplePath } from "@/lib/catalog";
import { measure, browserValue, tracking } from "@/lib/client";
import { Logo } from "../ui";
const links = [
  ["/#how", "How it works"],
  [samplePath, "Example film"],
  ["/pricing", "Pricing"],
  ["/help", "Help"],
];
export function Header() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const q = new URLSearchParams(location.search).get("utm_content") || "";
    if (campaigns.includes(q)) browserValue("sr-campaign", q);
    measure("public_visit");
  }, []);
  return (
    <header className="mast wrap">
      <Logo />
      <nav className={open ? "show" : ""}>
        {links.map(([href, label]) => (
          <a key={href} href={href} onClick={() => setOpen(false)}>
            {label}
          </a>
        ))}
        <a className="mobileOnly" href="/studio#resume">
          My films
        </a>
      </nav>
      <div className="headActions">
        <a className="plain my" href="/studio#resume">
          <FolderOpen size={18} />
          My films
        </a>
        <a className="btn dark small" href="/studio">
          Start a film <ArrowUpRight size={17} />
        </a>
        <button
          className="mobileOnly icon"
          aria-label="Toggle menu"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
export function PrivacyChoice() {
  const [yes, set] = useState(false);
  useEffect(() => {
    set(browserValue("sr-measure") === "yes");
  }, []);
  return (
    <label className="check">
      <input
        type="checkbox"
        checked={yes}
        onChange={(e) => {
          set(e.target.checked);
          browserValue("sr-measure", e.target.checked ? "yes" : "no");
          if (e.target.checked) measure("public_visit");
          void fetch("/api/consent", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ yes: tracking().consent }),
          });
        }}
      />{" "}
      Allow optional analytics and ad measurement
    </label>
  );
}
export function Print() {
  return (
    <button className="btn dark" onClick={() => window.print()}>
      Print this page
    </button>
  );
}
export function PlayLink() {
  return (
    <button
      className="plain watch"
      onClick={() => {
        const v = document.querySelector("video");
        if (v) {
          v.scrollIntoView({ block: "center" });
          if (v.paused) void v.play();
          else v.pause();
        }
      }}
    >
      <span className="ring">
        <Play size={12} fill="currentColor" />
      </span>{" "}
      Watch Dad’s film
    </button>
  );
}
export function Player({ full = false }: { full?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, play] = useState(false),
    [seconds, time] = useState(0),
    [silent, mute] = useState(false),
    [error, err] = useState(false);
  const [started, start] = useState(false);
  function toggle() {
    const v = video.current!;
    if (v.paused) void v.play().catch(() => err(true));
    else v.pause();
  }
  useEffect(() => {
    function seek() {
      const target = Number(location.hash.slice(2));
      if (
        location.hash.startsWith("#t") &&
        [0, 5, 9].includes(target) &&
        video.current
      ) {
        start(true);
        video.current.currentTime = target;
        void video.current.play().catch(() => {});
      }
    }
    seek();
    window.addEventListener("hashchange", seek);
    return () => window.removeEventListener("hashchange", seek);
  }, []);
  return (
    <div
      className={"cinema " + (full ? "wide " : "") + (started ? "started" : "")}
      id="film"
    >
      <video
        ref={video}
        src="/long-way.mp4"
        poster="/stills/cover-720.webp"
        preload="none"
        aria-label={sampleTitle + " • fictional opening with AI narration"}
        playsInline
        onClick={toggle}
        controls={started}
        onTimeUpdate={(e) => time(e.currentTarget.currentTime)}
        onPlay={() => {
          start(true);
          play(true);
          measure("sample_play");
        }}
        onPause={() => play(false)}
        onEnded={() => {
          start(false);
          play(false);
          time(0);
        }}
      >
        <track
          src="/long-way.vtt"
          kind="captions"
          srcLang="en"
          label="English"
        />
      </video>
      {!started && (
        <>
          <picture>
            <source
              media="(max-width: 680px)"
              srcSet="/stills/cover-720.webp"
            />
            <img
              alt="A father and daughter laughing in a car at sunset"
              fetchPriority="high"
              width="1536"
              height="1024"
              src="/stills/cover-1536.webp"
            />
          </picture>
          <div className="shade" />
          <span className="tag">
            <i />
            Fictional example · AI voice
          </span>
          <button
            title="Watch Dad’s film"
            aria-label="Play The Long Way Home"
            onClick={toggle}
            className="coverPlay"
          >
            <span>
              {playing ? <Pause /> : <Play fill="currentColor" size={29} />}
            </span>
          </button>
          <div className="playerFoot">
            <div className="filmName">
              <h2>{sampleTitle}</h2>
              <p>For Dad’s 60th birthday</p>
            </div>
            <div className="transport">
              <button
                className="icon"
                aria-label="Start example"
                onClick={toggle}
              >
                <Play size={16} fill="currentColor" />
              </button>
              <span>{clock(seconds)}</span>
              <input
                aria-label="Seek example"
                value={seconds}
                onChange={(e) => {
                  if (video.current) {
                    video.current.currentTime = Number(e.target.value);
                    toggle();
                  }
                }}
                type="range"
                min="0"
                max="15"
                step=".1"
              />
              <span>00:15</span>
              <button
                className="icon"
                aria-label={silent ? "Turn sound on" : "Mute"}
                onClick={() => {
                  video.current!.muted = !silent;
                  mute(!silent);
                }}
              >
                {silent ? <VolumeX size={19} /> : <Volume2 size={19} />}
              </button>
              <button
                aria-label="Full screen"
                className="icon"
                onClick={() => {
                  const v = video.current! as HTMLVideoElement & {
                    webkitEnterFullscreen?(): void;
                  };
                  toggle();
                  if (v.requestFullscreen)
                    void v.requestFullscreen().catch(() => {});
                  else v.webkitEnterFullscreen?.();
                }}
              >
                <Maximize size={17} />
              </button>
            </div>
          </div>
        </>
      )}
      {error && (
        <a className="fallback" href="/long-way.mp4">
          Open the sample MP4
        </a>
      )}
    </div>
  );
}
