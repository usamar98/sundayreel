// Shared by the web edition and the standalone offline gift. No HTML interpretation of family text.
window.openReelBook = function (root, data, initial = 0, changed) {
  let i = Math.min(initial, data.pages.length - 1),
    swipe,
    view,
    back = false;
  const de = (data.controls ?? data.lang) === "de",
    tr = (en, ge) => (de ? ge : en);
  if (data.brand) {
    if (root.tagName !== "MAIN") root.setAttribute("role", "region");
    root.setAttribute("aria-label", data.brand + " · " + tr("Memory book", "Erinnerungsbuch"));
  }
  function el(parent, tag, cls, text) {
    const n = document.createElement(tag);
    n.className = cls || "";
    if (text) n.textContent = text;
    parent.append(n);
    return n;
  }
  function button(parent, label, action, selected) {
    const b = el(parent, "button", "", label);
    b.type = "button";
    b.onclick = action;
    if (selected !== undefined)
      b.setAttribute("aria-pressed", String(selected));
    return b;
  }
  function stop() {
    root.querySelectorAll("audio,video").forEach((v) => {
      v.pause();
      v.removeAttribute("src");
      v.replaceChildren();
      v.load();
    });
  }
  function turn(n, focus = false) {
    if (n < 0 || n >= data.pages.length) return;
    i = n;
    view = null;
    back = false;
    changed?.(i);
    paint();
    if (focus)
      root.querySelector("[aria-current]")?.focus({ preventScroll: true });
  }
  function paint() {
    stop();
    root.replaceChildren();
    const p = data.pages[i];
    if (!p) return;
    if (data.cover) {
      const info = data.cover;
      if (view === "cover") {
        const cover = el(root, "section", "rb-cover");
        el(cover, "h2", "", info.title);
        const image = el(cover, "img");
        image.src = info.photo;
        image.alt = tr("Cover photograph", "Titelfoto");
        el(cover, "p", "rb-hand", info.note);
        if (info.signature) el(cover, "p", "rb-hand", info.signature);
        button(cover, tr("Open the book →", "Buch öffnen →"), () =>
          turn(0, true),
        ).focus({ preventScroll: true });
        return;
      }
      const header = el(root, "div", "rb-tools rb-book-title");
      el(header, "strong", "", info.title);
      button(header, tr("View cover", "Einband ansehen"), () => {
        view = "cover";
        paint();
      });
    }
    const spread = el(root, "div", "rb-spread");
    const photo = el(spread, "section", "rb-left"),
      letter = el(spread, "section", "rb-right");
    el(letter, "span", "rb-ribbon");
    el(
      letter,
      "small",
      "rb-kicker",
      p.label || p.date || tr("A memory book", "Ein Erinnerungsbuch"),
    );
    const title = el(letter, "h2", "rb-title");
    const t =
      p.title ||
      (p.mode === "pair"
        ? tr("Then and now", "Damals und heute")
        : p.mode === "letter"
          ? tr("With love", "Von Herzen")
          : tr("Remember when", "Weißt du noch"));
    const k = t.lastIndexOf(" ") + 1;
    title.append(document.createTextNode(p.emphasis ? t : t.slice(0, k)));
    el(title, "em", "", p.emphasis || t.slice(k));
    if (p.note) el(letter, "p", "rb-copy", p.note);
    if (p.signature) el(letter, "p", "rb-hand", p.signature);
    const actions = el(letter, "div", "rb-actions");
    const mode = view || "read";
    function set(v) {
      view = v;
      back = false;
      paint();
      root.querySelector(".rb-actions button")?.focus({ preventScroll: true });
    }
    function play(label, v) {
      button(actions, label, () => {
        set(v);
        const player = root.querySelector("video,audio");
        if (player)
          void player.play().catch(() => {
            player.controls = true;
          });
      });
    }
    if (mode !== "read")
      button(actions, tr("Show photo", "Foto zeigen"), () => set("read"));
    else {
      if (p.back) {
        const b = button(
          actions,
          back
            ? tr("Turn back", "Zurückdrehen")
            : tr("Turn photo over", "Foto umdrehen"),
          () => {
            back = !back;
            paint();
            root.querySelector(".rb-flip").focus({ preventScroll: true });
          },
        );
        b.className = "rb-flip";
      }
      if (p.pair)
        button(actions, tr("Then & now", "Damals und heute"), () =>
          set("compare"),
        );
      if (p.film)
        play(
          "▶  " +
            (p.start != null
              ? tr("Watch scene", "Szene ansehen")
              : tr("Play film", "Film abspielen")) +
            (p.label ? "  |  0:15" : ""),
          "watch",
        );
      if (p.clip) play("▶  " + tr("Watch clip", "Clip ansehen"), "clip");
      if (p.voice) play(tr("Listen", "Anhören"), "listen");
    }
    const print = el(photo, "div", "rb-print");
    const frame = el(print, "div", "rb-frame");
    const image = (src, cls) => {
      const im = el(frame, "img", cls);
      im.alt = p.alt || p.title || tr("Family photo", "Familienfoto");
      im.src = src;
      if (!cls) {
        im.style.objectPosition = (p.x ?? 50) + "% " + (p.y ?? 50) + "%";
        im.style.transformOrigin = im.style.objectPosition;
        im.style.transform =
          "rotate(" + (p.rotation || 0) + "deg) scale(" + (p.zoom || 1) + ")";
        if (p.color) im.style.filter = "contrast(1.06) saturate(1.12)";
      }
      return im;
    };
    if (["watch", "clip", "listen"].includes(mode)) {
      const video = mode !== "listen",
        src = mode === "clip" ? p.clip : video ? p.film : p.voice;
      if (!video) image(p.photo);
      print.classList.toggle("rb-screen", video);
      const v = el(video ? frame : photo, video ? "video" : "audio");
      v.controls = true;
      v.playsInline = true;
      v.preload = "metadata";
      if (!data.download) v.setAttribute("controlsList", "nodownload");
      if (video) {
        v.poster = p.photo;
        if (p.captions && mode === "watch") {
          const track = el(v, "track");
          track.kind = "captions";
          track.srclang = data.lang;
          track.label = data.lang === "de" ? "Deutsch" : "English";
          track.default = !!data.showCaptions;
          track.src = p.captions;
        }
      }
      const start =
        mode === "clip"
          ? 0
          : mode === "listen"
            ? p.listenStart || 0
            : p.start || 0;
      const end = mode === "listen" ? p.listenEnd : p.end;
      v.src = src;
      v.addEventListener("loadedmetadata", () => {
        if (start) v.currentTime = start;
      });
      v.addEventListener("timeupdate", () => {
        if (mode !== "clip" && end && v.currentTime >= end) {
          v.pause();
          v.currentTime = start;
        }
      });
      v.addEventListener("play", () => {
        if (v.currentTime < start) v.currentTime = start;
        document.querySelectorAll("video,audio").forEach((other) => {
          if (other !== v) other.pause();
        });
      });
      const tools = el(photo, "div", "rb-tools");
      button(tools, tr("Replay", "Noch einmal"), () => {
        v.currentTime = start;
        void v.play().catch(() => {});
      });
      if (video && (v.requestFullscreen || v.webkitEnterFullscreen))
        button(tools, tr("Full screen", "Vollbild"), () =>
          v.requestFullscreen
            ? v.requestFullscreen()
            : v.webkitEnterFullscreen(),
        );
      if (mode === "watch" && data.download && p.start == null) {
        const a = el(tools, "a", "", tr("Save film", "Film speichern"));
        a.download = data.filmName;
        a.href = src.startsWith("/api/") ? src + "&download=1" : src;
      }
    } else if (mode === "compare") {
      print.classList.add("rb-compare");
      image(p.photo);
      const after = image(p.pair, "rb-now");
      const bar = el(frame, "span", "rb-line");
      el(bar, "b", "", "↔");
      const range = el(frame, "input");
      range.type = "range";
      range.min = "0";
      range.max = "100";
      range.value = "50";
      range.setAttribute("aria-label", tr("Then and now", "Damals und heute"));
      range.oninput = () => {
        after.style.clipPath = "inset(0 0 0 " + range.value + "%)";
        bar.style.left = range.value + "%";
      };
      range.oninput();
      const tools = el(photo, "div", "rb-tools");
      for (const [label, val] of [
        [tr("Then", "Damals"), "100"],
        [tr("Now", "Heute"), "0"],
      ])
        button(tools, label, () => {
          range.value = val;
          range.oninput();
        });
      range.focus({ preventScroll: true });
    } else {
      if (back) {
        frame.classList.add("rb-back");
        el(frame, "p", "rb-hand", p.back || p.note);
      } else image(p.mode === "pair" ? p.pair : p.photo);
    }
    if (p.caption && mode === "read") el(print, "p", "rb-hand", p.caption);
    [photo, letter].forEach((side, j) =>
      el(side, "span", "rb-folio", String(i * 2 + 1 + j)),
    );
    const nav = el(root, "nav", "rb-nav");
    nav.setAttribute("aria-label", tr("Book pages", "Buchseiten"));
    button(nav, tr("← Previous", "← Zurück"), () =>
      turn(i - 1, true),
    ).disabled = i === 0;
    const dots = el(nav, "div", "rb-dots");
    data.pages.forEach((_, idx) => {
      const dot = button(dots, "", () => turn(idx, true));
      dot.setAttribute("aria-label", tr("Spread ", "Doppelseite ") + (idx + 1));
      if (idx === i) dot.setAttribute("aria-current", "page");
    });
    button(
      nav,
      i === data.pages.length - 1
        ? tr("Start over", "Zum Anfang")
        : tr("Next page →", "Weiter →"),
      () => turn((i + 1) % data.pages.length, true),
    );
    if (data.timeline && data.pages.some((s) => s.date)) {
      const menu = el(root, "div", "rb-tools");
      el(menu, "strong", "", tr("Family timeline", "Familienchronik"));
      data.pages.forEach((s, j) =>
        button(
          menu,
          [s.date, s.title || s.caption || String(j + 1)]
            .filter(Boolean)
            .join(" · "),
          () => turn(j, true),
          i === j,
        ),
      );
    }
  }
  const ignore = (e) =>
    e.target.closest(
      "input,textarea,a,button,video,audio,select,[contenteditable]",
    );
  const keys = (e) => {
    if (root.closest("[data-embedded-book]") && !root.contains(e.target)) return;
    if (
      e.target.closest?.(
        "input,textarea,video,audio,select,[contenteditable]",
      ) ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey
    )
      return;
    if (
      !root.contains(document.activeElement) &&
      document.activeElement !== document.body
    )
      return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      turn(view === "cover" ? 0 : i + (e.key === "ArrowRight" ? 1 : -1), true);
    }
  };
  const begin = (e) => {
    swipe = ignore(e) ? null : e.touches[0];
  };
  const end = (e) => {
    if (!swipe) return;
    const x = swipe.clientX - e.changedTouches[0].clientX,
      y = swipe.clientY - e.changedTouches[0].clientY;
    swipe = null;
    if (Math.abs(x) > 55 && Math.abs(x) > Math.abs(y) * 1.6)
      turn(view === "cover" ? 0 : i + Math.sign(x));
  };
  document.addEventListener("keydown", keys);
  root.addEventListener("touchstart", begin, { passive: true });
  root.addEventListener("touchend", end);
  paint();
  return () => {
    stop();
    document.removeEventListener("keydown", keys);
    root.removeEventListener("touchstart", begin);
    root.removeEventListener("touchend", end);
    root.replaceChildren();
  };
};
