import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";
import { workerIdentity } from "./worker-identity";
import { ensure } from "./db";

type Identity = typeof workerIdentity;
let keys: JWTVerifyGetKey | undefined;

export async function verifyWorker(
  request: Request,
  identity: Identity = workerIdentity,
  verifyKey?: JWTVerifyGetKey,
) {
  const { issuer, subject, audience } = identity;
  const match = /^org:([\w-]+):project:(proj_[\w-]+):env:PRODUCTION:prod$/.exec(
    subject,
  );
  const bearer = request.headers.get("authorization");
  ensure(
    bearer &&
      bearer.startsWith("Bearer ") &&
      bearer.length < 8192 &&
      match &&
      /^https:\/\/oidc\.trigger\.dev\/[a-z0-9-]+$/.test(issuer),
  );
  const key =
    verifyKey ??
    (keys ??= createRemoteJWKSet(new URL(issuer + "/.well-known/jwks.json")));
  const { payload } = await jwtVerify(bearer.slice(7), key, {
    algorithms: ["RS256"],
    issuer,
    audience,
    subject,
    maxTokenAge: "5m",
    requiredClaims: ["exp", "iat", "jti"],
    clockTolerance: 5,
  });
  ensure(
    payload.org_id === match[1] &&
      payload.project_ref === match[2] &&
      payload.environment_type === "PRODUCTION" &&
      typeof payload.run_id === "string" &&
      (payload.task_id === identity.poll ||
        payload.task_id === identity.render ||
        payload.task_id === identity.check),
  );
  return { task: payload.task_id, run: payload.run_id };
}
