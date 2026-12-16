// This script lives exclusively in a sandboxed, public, no-referrer document.
(() => {
  if (
    window.parent === window ||
    location.pathname !== "/measurement" ||
    location.search ||
    location.hash
  )
    return;
  const ids = JSON.parse(
    decodeURIComponent(document.currentScript.dataset.settings),
  );
  const url = location.origin + "/";
  const accepted = new Set([
    "PageView",
    "ViewContent",
    "ExamplePlayed",
    "ExampleCompleted",
    "MemoryBookOpened",
    "MemoryBookPageTurned",
    "Purchase",
  ]);
  const seen = new Set();
  function script(src) {
    const el = document.createElement("script");
    el.async = true;
    el.referrerPolicy = "no-referrer";
    el.src = src;
    document.head.append(el);
  }
  function attempt(work) {
    try {
      work();
    } catch {
      /* Vendor blocking must not affect other adapters. */
    }
  }
  function google() {
    window.dataLayer.push(arguments);
  }
  if (ids.meta)
    attempt(() => {
      const fb = function () {
        fb.callMethod
          ? fb.callMethod.apply(fb, arguments)
          : fb.queue.push(arguments);
      };
      window.fbq = window._fbq = fb;
      fb.push = fb;
      fb.loaded = true;
      fb.version = "2.0";
      fb.queue = [];
      fb("set", "autoConfig", false, ids.meta);
      fb("init", ids.meta);
      script("https://connect.facebook.net/en_US/fbevents.js");
    });
  if (ids.snap)
    attempt(() => {
      const snap = function () {
        snap.handleRequest
          ? snap.handleRequest.apply(snap, arguments)
          : snap.queue.push(arguments);
      };
      window.snaptr = snap;
      snap.queue = [];
      snap("init", ids.snap, {});
      script("https://sc-static.net/scevent.min.js");
    });
  if (ids.tiktok)
    attempt(() => {
      window.TiktokAnalyticsObject = "ttq";
      const q = (window.ttq = []);
      q.methods = [
        "page",
        "track",
        "identify",
        "instances",
        "debug",
        "on",
        "off",
        "once",
        "ready",
        "alias",
        "group",
        "enableCookie",
        "disableCookie",
        "holdConsent",
        "revokeConsent",
        "grantConsent",
      ];
      for (const name of q.methods)
        q[name] = (...args) => q.push([name, ...args]);
      const host = "https://analytics.tiktok.com/i18n/pixel/events.js";
      q._i = { [ids.tiktok]: [] };
      q._i[ids.tiktok]._u = host;
      q._o = { [ids.tiktok]: {} };
      q._t = { [ids.tiktok]: Date.now() };
      q.disableCookie();
      script(host + "?sdkid=" + ids.tiktok + "&lib=ttq");
    });
  if (ids.ga || ids.ads)
    attempt(() => {
      window.dataLayer = [];
      window.gtag = google;
      google("consent", "default", {
        ad_storage: "denied",
        ad_user_data: "granted",
        ad_personalization: "denied",
        analytics_storage: "denied",
      });
      google("js", new Date());
      for (const id of [ids.ga, ids.ads])
        if (id)
          google("config", id, {
            send_page_view: false,
            allow_google_signals: false,
            allow_ad_personalization_signals: false,
            page_location: url,
            page_referrer: "",
          });
      script(
        "https://www.googletagmanager.com/gtag/js?id=" + (ids.ga || ids.ads),
      );
    });
  addEventListener("message", (event) => {
    if (event.source !== parent || event.origin !== location.origin) return;
    const e = event.data;
    if (
      !e ||
      !accepted.has(e.name) ||
      !/^[0-9a-f-]{36,64}$/.test(e.id) ||
      seen.has(e.id)
    )
      return;
    const buy = e.name === "Purchase";
    if (
      buy &&
      (!["USD", "CAD", "EUR"].includes(e.currency) ||
        !Number.isFinite(e.value) ||
        e.value <= 0)
    )
      return;
    seen.add(e.id);
    const data = buy ? { currency: e.currency, value: e.value } : {};
    if (ids.meta)
      attempt(() =>
        window.fbq(
          ["PageView", "ViewContent", "Purchase"].includes(e.name)
            ? "track"
            : "trackCustom",
          e.name,
          data,
          { eventID: e.id },
        ),
      );
    if (ids.snap)
      attempt(() => {
        const key = {
          PageView: "PAGE_VIEW",
          ViewContent: "VIEW_CONTENT",
          Purchase: "PURCHASE",
          ExamplePlayed: "CUSTOM_EVENT_1",
          ExampleCompleted: "CUSTOM_EVENT_2",
          MemoryBookOpened: "CUSTOM_EVENT_3",
          MemoryBookPageTurned: "CUSTOM_EVENT_4",
        }[e.name];
        window.snaptr(
          "track",
          key,
          buy
            ? {
                currency: e.currency,
                price: e.value,
                transaction_id: e.id,
                client_dedup_id: e.id,
              }
            : { client_dedup_id: e.id },
        );
      });
    if (ids.tiktok)
      attempt(() => {
        if (e.name === "PageView") window.ttq.page();
        else window.ttq.track(e.name, data, { event_id: e.id });
      });
    if (ids.ga)
      attempt(() => {
        const name =
          {
            PageView: "page_view",
            ViewContent: "view_item",
            Purchase: "purchase",
          }[e.name] ||
          e.name.replace(/[A-Z]/g, (s) => "_" + s.toLowerCase()).slice(1);
        google("event", name, {
          ...data,
          send_to: ids.ga,
          page_location: url,
          page_referrer: "",
          ...(buy ? { transaction_id: e.id } : {}),
          ...(buy || e.name === "ViewContent"
            ? {
                items: [
                  {
                    item_name: "Sunday Reel",
                    quantity: 1,
                    ...(buy ? { price: e.value } : {}),
                  },
                ],
              }
            : {}),
        });
      });
    if (ids.ads && buy)
      attempt(() =>
        google("event", "conversion", {
          ...data,
          transaction_id: e.id,
          send_to: ids.ads + "/" + ids.label,
          page_location: url,
          page_referrer: "",
        }),
      );
  });
  parent.postMessage("sunday-reel:ready", location.origin);
})();
