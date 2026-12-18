import { canonicalOrigin } from "./brand";

// Public identifiers, never access keys. Issuer and subject are pinned before
// verifying a token. Never obtain the JWKS host from an incoming request.
export const workerIdentity = {
  issuer: "https://oidc.trigger.dev/scenseofus-ec95",
  subject:
    "org:cmxs9apf600dzn10p68wq7g4y:project:proj_fusohckoyysbikwmvgbu:env:PRODUCTION:prod",
  audience: canonicalOrigin + "/api/worker",
  poll: "scenes-check-queue",
  render: "scenes-render-film",
  check: "scenes-verify-encoder",
};
