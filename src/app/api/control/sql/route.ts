import type { QueryArrayConfig } from "pg";
import { audit, requireAdmin } from "@/lib/server/admin";
import { dbConfigured, readOnly } from "@/lib/server/db";
import { json, readJson } from "@/lib/server/guard";

const MAX_ROWS = 500;
const ALLOWED = /^\s*(select|with|table|values|show|explain)\b/i;

/**
 * SQL box for the owner. It can look at anything and change nothing:
 *  - one statement at a time (the extended protocol refuses a second one)
 *  - inside a READ ONLY transaction that is always rolled back
 *  - stopped after 5 seconds, and cut off at 500 rows
 */
export async function POST(request: Request) {
  const no = await requireAdmin(request);
  if (no) return no;
  if (!dbConfigured()) return json({ error: "No database is connected yet." }, 409);

  const sql = String((await readJson(request, 20_000))?.sql ?? "").replace(/;\s*$/, "");
  if (!ALLOWED.test(sql)) return json({ error: "Only reading is allowed here: start with SELECT, WITH, TABLE, VALUES, SHOW or EXPLAIN." }, 400);
  await audit("sql", sql);

  const started = Date.now();
  const single = (text: string): QueryArrayConfig & { queryMode: "extended" } => ({ text, rowMode: "array", queryMode: "extended" });
  try {
    const result = await readOnly(async (db) => {
      if (/^\s*(show|explain)\b/i.test(sql)) return db.query(single(sql));
      await db.query(single(`DECLARE console NO SCROLL CURSOR FOR ${sql}`));
      return db.query(single(`FETCH ${MAX_ROWS + 1} FROM console`));
    });
    return json({
      columns: result.fields.map((f) => f.name),
      rows: result.rows.slice(0, MAX_ROWS),
      cut: result.rows.length > MAX_ROWS,
      ms: Date.now() - started,
    });
  } catch (e) {
    return json({ error: (e as Error).message }, 400);
  }
}
