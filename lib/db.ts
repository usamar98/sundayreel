import { DatabaseSync } from "node:sqlite";
import postgres from "postgres";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { createHash, randomBytes } from "node:crypto";
import { hostedOrigin } from "./domain";
export const cloud = process.env.REEL_MODE === "cloud";
export const local =
  !cloud &&
  !process.env.VERCEL &&
  ["127.0.0.1", "localhost"].includes(new URL(hostedOrigin(process.env)).hostname);
export const root = path.resolve(process.env.REEL_DATA || ".private");
export const token = () => randomBytes(32).toString("base64url");
export const digest = (s: string) =>
  createHash("sha256").update(s).digest("hex");
export const day = 86400000;
export class Problem extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export function ensure(
  v: unknown,
  message = "This private link is unavailable.",
  status = 403,
): asserts v {
  if (!v) throw new Problem(message, status);
}
let pg: ReturnType<typeof postgres> | undefined, db: DatabaseSync | undefined;
function remote() {
  ensure(
    cloud && process.env.DATABASE_URL,
    "The database is unavailable.",
    503,
  );
  return (pg ??= postgres(process.env.DATABASE_URL, {
    ssl: "require",
    prepare: false,
    max: 3,
    idle_timeout: 20,
  }));
}
function sqlite() {
  ensure(local, "Private storage is unavailable. Please try again later.", 503);
  if (!db) {
    mkdirSync(root, { recursive: true });
    db = new DatabaseSync(path.join(root, "reel.sqlite"));
    db.exec(
      "pragma busy_timeout=5000;pragma journal_mode=WAL;pragma secure_delete=on;create table if not exists records(kind text,id text,rev integer default 1,body text,primary key(kind,id));",
    );
  }
  return db;
}
type Row = { id: string; rev: number; body: string };
async function read(kind: string, id: string): Promise<Row | undefined> {
  if (cloud)
    return (
      await remote()<
        Row[]
      >`select id,rev,body::text from reel.records where kind=${kind} and id=${id}`
    )[0];
  return sqlite()
    .prepare("select * from records where kind=? and id=?")
    .get(kind, id) as Row | undefined;
}
export async function get<T>(kind: string, id: string): Promise<T | undefined> {
  const r = await read(kind, id);
  if (r) return JSON.parse(r.body);
}
export async function list<T>(kind: string, workOnly = false) {
  const rows = cloud
    ? await remote()<
        Row[]
      >`select id,rev,body::text from reel.records where kind=${kind} and (${!workOnly} or body @? '$.jobs[*] ? (@.status == "queued" || @.status == "running")')`
    : (sqlite()
        .prepare(
          "select * from records where kind=?" +
            (workOnly
              ? ` and exists(select 1 from json_each(body,'$.jobs') where json_extract(value,'$.status') in ('queued','running'))`
              : ""),
        )
        .all(kind) as Row[]);
  return rows.map((row) => ({ id: row.id, data: JSON.parse(row.body) as T }));
}
// Optimistic compare and swap works across worker processes and serverless instances.
// Callbacks must be synchronous, free of side effects and safe to run again.
export async function change<T, R>(
  kind: string,
  id: string,
  apply: (data: T | undefined) => [T | undefined, R],
): Promise<R> {
  for (let n = 0; n < 16; n++) {
    const row = await read(kind, id);
    const [value, result] = apply(row ? JSON.parse(row.body) : undefined);
    const body = JSON.stringify(value);
    if (!row && !value) return result;
    let changed;
    if (cloud) {
      const sql = remote();
      changed = (
        await (!row
          ? sql`insert into reel.records(kind,id,body) values(${kind},${id},${body}::jsonb) on conflict do nothing`
          : value === undefined
            ? sql`delete from reel.records where kind=${kind} and id=${id} and rev=${row.rev}`
            : sql`update reel.records set rev=rev+1,body=${body}::jsonb where kind=${kind} and id=${id} and rev=${row.rev}`)
      ).count;
    } else {
      const sql = sqlite();
      changed = (
        !row
          ? sql
              .prepare(
                "insert or ignore into records(kind,id,body) values(?,?,?)",
              )
              .run(kind, id, body)
          : value === undefined
            ? sql
                .prepare("delete from records where kind=? and id=? and rev=?")
                .run(kind, id, row.rev)
            : sql
                .prepare(
                  "update records set rev=rev+1,body=? where kind=? and id=? and rev=?",
                )
                .run(body, kind, id, row.rev)
      ).changes;
    }
    if (changed) return result;
  }
  throw new Problem("A save is in progress. Retry in a moment.", 409);
}
export const set = (kind: string, id: string, value: unknown) =>
  change(kind, id, () => [value, true]);
export async function limit(id: string, max: number, period = 60000) {
  await change<{ count: number; until: number }, void>(
    "limit",
    digest(id),
    (v) => {
      const now = Date.now(),
        c = v && v.until > now ? v : { count: 0, until: now + period };
      ensure(++c.count <= max, "Too many requests. Try again later.", 429);
      return [c, undefined];
    },
  );
}
export async function reserve(cents: number) {
  if (local) return;
  ensure(
    Number.isFinite(cents) && cents > 0,
    "A cost estimate is required before processing.",
    503,
  );
  await change<number, void>(
    "budget",
    new Date().toISOString().slice(0, 10),
    (n) => {
      const total = (n || 0) + cents;
      ensure(
        total <= Number(process.env.DAILY_CAP_CENTS || 0),
        "Today’s processing budget is full. Use the browser preview or try tomorrow.",
        429,
      );
      return [total, undefined];
    },
  );
}
