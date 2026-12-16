import { brand, bridgeSignal } from "./brand";
import { api, tracking } from "./client";
import { names, type EventKey } from "./measurement";
import { englishPath, germanPaths, privatePaths } from "./locales";

type Outgoing = { name: string; id: string; value?: number; currency?: string };
let frame: HTMLIFrameElement | undefined;
let ready = false;
const queue: Outgoing[] = [];

function allowed() {
  const path = englishPath(location.pathname);
  return (
    process.env.NEXT_PUBLIC_PIXELS === "1" &&
    location.protocol === "https:" &&
    Object.hasOwn(germanPaths, path) &&
    !privatePaths.includes(path) &&
    tracking().consent
  );
}
function send(event: Outgoing) {
  if (!allowed()) return;
  if (!ready) {
    if (queue.length < 50) queue.push(event);
    return;
  }
  // The sandbox has a unique opaque origin. This receiver is a child
  // we created. Messages carry no page addresses or private identifiers.
  frame?.contentWindow?.postMessage(event, "*");
}
function receive(e: MessageEvent) {
  if (
    ready ||
    !allowed() ||
    !frame ||
    e.source !== frame.contentWindow ||
    e.data !== bridgeSignal
  )
    return;
  ready = true;
  queue.splice(0).forEach(send);
  void api<Outgoing[]>("conversions", {
    ...tracking(),
    path: location.pathname,
  })
    .then((rows) => {
      if (allowed()) for (const row of rows) send(row);
    })
    .catch(() => {});
}
function onStorage(event: StorageEvent) {
  if (
    (event.key === null || event.key === "sr-measure") &&
    event.newValue !== "yes"
  )
    stop();
}
export function stop() {
  frame?.remove();
  frame = undefined;
  queue.splice(0);
  ready = false;
  removeEventListener("message", receive);
  removeEventListener("storage", onStorage);
  removeEventListener("pagehide", stop);
  document.cookie =
    "reel-opt-in=; Path=/measurement; Max-Age=0; SameSite=Strict; Secure";
}
export function dispatch(key: EventKey) {
  if (!allowed()) return;
  if (!frame) {
    document.cookie =
      "reel-opt-in=1; Path=/measurement; SameSite=Strict; Secure";
    frame = document.createElement("iframe");
    frame.hidden = true;
    frame.title = brand;
    frame.setAttribute("sandbox", "allow-scripts");
    frame.referrerPolicy = "no-referrer";
    frame.src = "/measurement";
    addEventListener("message", receive);
    addEventListener("storage", onStorage);
    addEventListener("pagehide", stop);
    document.body.append(frame);
  }
  send({ name: names[key], id: crypto.randomUUID() });
}
