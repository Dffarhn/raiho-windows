import { createClient } from "npm:@supabase/supabase-js@2";
import * as jose from "npm:jose@5";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
};
function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}
function optionsResponse() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

async function getUserIdFromRequest(req: Request): Promise<string | null> {
  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return null;
  const token = auth.slice(7);
  const secret = Deno.env.get("RAIHO_JWT_SECRET");
  if (!secret) return null;
  try {
    const { payload } = await jose.jwtVerify(token, new TextEncoder().encode(secret));
    const sub = payload.sub;
    return typeof sub === "string" ? sub : null;
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return optionsResponse();

  const userId = await getUserIdFromRequest(req);
  if (!userId) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } }
  );

  async function isMember(gid: string): Promise<boolean> {
    const { data } = await supabaseAdmin
      .from("raiho_group_members")
      .select("id")
      .eq("group_id", gid)
      .eq("user_id", userId)
      .single();
    return !!data;
  }

  const url = new URL(req.url);
  const groupId = url.searchParams.get("group_id");

  try {
    if (req.method === "GET") {
      if (!groupId) {
        return jsonResponse({ error: "group_id required" }, 400);
      }
      if (!(await isMember(groupId))) {
        return jsonResponse({ error: "Forbidden" }, 403);
      }
      const { data: notes, error } = await supabaseAdmin
        .from("raiho_notes")
        .select("id, group_id, title, content, created_by, created_at, updated_at")
        .eq("group_id", groupId)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return jsonResponse({ notes: notes ?? [] });
    }

    if (req.method === "POST") {
      const body = await req.json();
      const gid = body?.group_id ?? groupId;
      if (!gid) {
        return jsonResponse({ error: "group_id required" }, 400);
      }
      if (!(await isMember(gid))) {
        return jsonResponse({ error: "Forbidden" }, 403);
      }
      const title = body?.title?.trim() ?? "";
      const content = body?.content ?? "";
      const { data: note, error } = await supabaseAdmin
        .from("raiho_notes")
        .insert({
          group_id: gid,
          title,
          content,
          created_by: userId,
        })
        .select("id, group_id, title, content, created_by, created_at, updated_at")
        .single();
      if (error) throw error;
      return jsonResponse({ note });
    }

    if (req.method === "PATCH" || req.method === "DELETE") {
      const body = req.method === "PATCH" ? await req.json() : {};
      const noteId = body?.id ?? url.searchParams.get("id");
      if (!noteId) {
        return jsonResponse({ error: "note id required" }, 400);
      }
      const { data: note } = await supabaseAdmin
        .from("raiho_notes")
        .select("id, group_id")
        .eq("id", noteId)
        .single();
      if (!note || !(await isMember(note.group_id))) {
        return jsonResponse({ error: "Forbidden" }, 403);
      }
      if (req.method === "PATCH") {
        const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
        if (body.title !== undefined) updates.title = String(body.title).trim();
        if (body.content !== undefined) updates.content = body.content;
        const { data: updated, error } = await supabaseAdmin
          .from("raiho_notes")
          .update(updates)
          .eq("id", noteId)
          .select("id, group_id, title, content, created_by, created_at, updated_at")
          .single();
        if (error) throw error;
        return jsonResponse({ note: updated });
      }
      await supabaseAdmin.from("raiho_notes").delete().eq("id", noteId);
      return jsonResponse({ ok: true });
    }

    return jsonResponse({ error: "Method not allowed" }, 405);
  } catch (e) {
    console.error(e);
    return jsonResponse({ error: "Server error" }, 500);
  }
});
