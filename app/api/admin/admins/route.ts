import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "edge";
export const dynamic = "force-dynamic";

function service() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}

type Db = ReturnType<typeof service>;

async function requireAdmin(req: NextRequest, db: Db) {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data } = await db.auth.getUser(token);
  const user = data?.user;
  if (!user) return null;
  const { data: row } = await db
    .from("admins")
    .select("id, role")
    .eq("id", user.id)
    .maybeSingle();
  return row ? { user, role: (row as any).role as string | null } : null;
}

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function GET(req: NextRequest) {
  const db = service();
  const me = await requireAdmin(req, db);
  if (!me) return fail("Not allowed", 403);

  const { data: rows, error } = await db.from("admins").select("id, full_name");
  if (error) return fail(error.message, 500);

  const admins = await Promise.all(
    (rows ?? []).map(async (r: any) => {
      const { data } = await db.auth.admin.getUserById(r.id);
      return {
        user_id: r.id as string,
        full_name: (r.full_name as string | null) ?? null,
        email: data?.user?.email ?? null,
        is_me: r.id === me.user.id,
      };
    })
  );
  return NextResponse.json({ admins });
}

export async function POST(req: NextRequest) {
  const db = service();
  const me = await requireAdmin(req, db);
  if (!me) return fail("Not allowed", 403);

  const body = await req.json().catch(() => ({}));
  const email = String(body.email ?? "").trim().toLowerCase();
  const fullName = String(body.full_name ?? "").trim();
  const password = String(body.password ?? "");
  if (!fullName) return fail("Enter the person's full name.", 400);
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail("Enter a valid email address.", 400);

  let userId: string | undefined;

  if (password) {
    if (password.length < 8) return fail("Password must be at least 8 characters.", 400);
    const { data, error } = await db.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (data?.user) userId = data.user.id;
    else if (error && !/already|registered|exists/i.test(error.message)) {
      return fail(error.message, 400);
    }
  }

  if (!userId) {
    for (let page = 1; page <= 10 && !userId; page++) {
      const { data } = await db.auth.admin.listUsers({ page, perPage: 200 });
      const users = data?.users ?? [];
      userId = users.find((u: any) => (u.email ?? "").toLowerCase() === email)?.id;
      if (users.length < 200) break;
    }
  }

  if (!userId) {
    return fail("No account with that email yet. Enter a temporary password to create one.", 404);
  }

  const { data: existing } = await db
    .from("admins")
    .select("id")
    .eq("id", userId)
    .maybeSingle();
  if (!existing) {
    // Reuse the same role value the current admin has, so any role rules still pass.
    const row: Record<string, any> = { id: userId, full_name: fullName };
    if (me.role) row.role = me.role;
    const { error } = await db.from("admins").insert(row);
    if (error) return fail(error.message, 500);
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const db = service();
  const me = await requireAdmin(req, db);
  if (!me) return fail("Not allowed", 403);

  const body = await req.json().catch(() => ({}));
  const userId = String(body.user_id ?? "");
  if (!userId) return fail("Missing user.", 400);
  if (userId === me.user.id) return fail("You can't remove yourself.", 400);

  const { count } = await db.from("admins").select("id", { count: "exact", head: true });
  if ((count ?? 0) <= 1) return fail("You can't remove the last admin.", 400);

  const { error } = await db.from("admins").delete().eq("id", userId);
  if (error) return fail(error.message, 500);
  return NextResponse.json({ ok: true });
}
