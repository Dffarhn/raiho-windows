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

  try {
    if (req.method === "GET") {
      const { data: memberships } = await supabaseAdmin
        .from("raiho_group_members")
        .select("group_id")
        .eq("user_id", userId);
      const groupIds = (memberships ?? []).map((m) => m.group_id);
      if (groupIds.length === 0) {
        return jsonResponse({ groups: [] });
      }
      const { data: groups, error } = await supabaseAdmin
        .from("raiho_groups")
        .select("id, name, created_by, created_at, updated_at")
        .in("id", groupIds)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return jsonResponse({ groups: groups ?? [] });
    }

    if (req.method === "POST") {
      const body = await req.json();
      const name = body?.name?.trim();
      if (!name) {
        return jsonResponse({ error: "name required" }, 400);
      }
      const { data: group, error } = await supabaseAdmin
        .from("raiho_groups")
        .insert({ name, created_by: userId })
        .select("id, name, created_by, created_at, updated_at")
        .single();
      if (error) throw error;
      await supabaseAdmin.from("raiho_group_members").insert({
        group_id: group.id,
        user_id: userId,
        role: "owner",
      });
      return jsonResponse({ group });
    }

    return jsonResponse({ error: "Method not allowed" }, 405);
  } catch (e) {
    console.error(e);
    return jsonResponse({ error: "Server error" }, 500);
  }
});
