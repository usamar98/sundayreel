import type { Sql } from "postgres";

export type RecordRow = { id: string; rev: number; body: string };

// The shared store serializes once, for both SQLite and PostgreSQL. Bind that
// JSON as text so postgres.js never serializes the string a second time.
// #>> '{}' returns JSON text for objects/numbers and unwraps legacy strings.
// Reads never rewrite a project. The next successful edit normalizes the row.
export function postgresRecords(sql: Sql) {
  return {
    async read(kind: string, id: string) {
      const [row] = await sql<RecordRow[]>`
        select id,rev,body #>> '{}' as body from reel.records
        where kind=${kind} and id=${id}`;
      return row;
    },
    async list(kind: string, workOnly: boolean) {
      return sql<RecordRow[]>`
        select id,rev,body #>> '{}' as body from reel.records
        where kind=${kind} ${
          workOnly
            ? sql`and (
          body @? '$.jobs[*] ? (@.status == "queued" || @.status == "running")'
          or body @? '$.motions[*] ? (@.status == "queued" || @.status == "running")'
          or case when jsonb_typeof(body) = 'string' then
            (body #>> '{}')::jsonb @? '$.jobs[*] ? (@.status == "queued" || @.status == "running")'
            or (body #>> '{}')::jsonb @? '$.motions[*] ? (@.status == "queued" || @.status == "running")'
          else false end
        )`
            : sql``
        }`;
    },
    async write(
      kind: string,
      id: string,
      body: string | undefined,
      rev?: number,
    ) {
      if (rev === undefined) {
        if (body === undefined) return 0;
        return (
          await sql`insert into reel.records(kind,id,body)
          values(${kind},${id},${body}::text::jsonb) on conflict do nothing`
        ).count;
      }
      if (body === undefined)
        return (
          await sql`delete from reel.records
          where kind=${kind} and id=${id} and rev=${rev}`
        ).count;
      return (
        await sql`update reel.records set rev=rev+1,body=${body}::text::jsonb
        where kind=${kind} and id=${id} and rev=${rev}`
      ).count;
    },
  };
}
