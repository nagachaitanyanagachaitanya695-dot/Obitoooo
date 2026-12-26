import { audit, requireAdmin } from "@/lib/server/admin";
import { dbConfigured, write } from "@/lib/server/db";
import { json, readJson } from "@/lib/server/guard";
import { listInquiries, STATUSES } from "@/lib/server/inbox";

const PAGE = 100;
const ID = /^\d{1,18}$/;
const isStatus = (s: unknown): s is (typeof STATUSES)[number] => STATUSES.includes(s as (typeof STATUSES)[number]);
const busy = (e: unknown) => {
  console.error("console: inquiries:", (e as Error).message);
  return json({ error: "The database didn't answer. Try again." }, 503, { "Retry-After": "2" });
};

export async function GET(request: Request) {
  const no = await requireAdmin(request);
  if (no) return no;
  if (!dbConfigured()) return json({ rows: [], more: false });
  const q = new URL(request.url).searchParams;
  const before = q.get("before") ?? "";
  const status = q.get("status");
  try {
    const rows = await listInquiries({
      before: ID.test(before) ? before : undefined,
      status: isStatus(status) ? status : undefined,
      search: q.get("q")?.trim().slice(0, 100) || undefined,
      limit: PAGE + 1,
    });
    return json({ rows: rows.slice(0, PAGE), more: rows.length > PAGE });
  } catch (e) {
    return busy(e);
  }
}

export async function PATCH(request: Request) {
  const no = await requireAdmin(request);
  if (no) return no;
  const body = await readJson(request, 1000);
  const id = String(body?.id ?? "");
  if (!ID.test(id) || !isStatus(body?.status)) return json({ error: "Invalid request." }, 400);
  try {
    const r = await write("UPDATE inquiries SET status = $2 WHERE id = $1", [id, body.status]);
    if (!r.rowCount) return json({ error: "That inquiry no longer exists." }, 404);
    await audit("status", `#${id} → ${body.status}`);
    return json({ ok: true });
  } catch (e) {
    return busy(e);
  }
}

export async function DELETE(request: Request) {
  const no = await requireAdmin(request);
  if (no) return no;
  const id = String((await readJson(request, 1000))?.id ?? "");
  if (!ID.test(id)) return json({ error: "Invalid request." }, 400);
  try {
    await write("DELETE FROM inquiries WHERE id = $1", [id]);
    await audit("delete", `#${id}`);
    return json({ ok: true });
  } catch (e) {
    return busy(e);
  }
}
