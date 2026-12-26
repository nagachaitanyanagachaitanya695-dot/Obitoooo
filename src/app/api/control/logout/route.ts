import { endSession, requireAdmin } from "@/lib/server/admin";
import { json } from "@/lib/server/guard";

export async function POST(request: Request) {
  const no = await requireAdmin(request);
  if (no) return no;
  await endSession();
  return json({ ok: true });
}
