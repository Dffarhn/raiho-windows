import { createClient } from "npm:@supabase/supabase-js@2";
import * as jose from "npm:jose@5";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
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
      const { data: row, error } = await supabaseAdmin
        .from("raiho_user_ai_config")
        .select("config")
        .eq("user_id", userId)
        .maybeSingle();

      if (error) throw error;
      const config = (row?.config as Record<string, unknown>) || {};
      return jsonResponse({ config });
    }

    if (req.method === "POST") {
      const body = await req.json();
      const config = body?.config;
      if (config === undefined || typeof config !== "object") {
        return jsonResponse({ error: "config required (object)" }, 400);
      }

      const { error } = await supabaseAdmin
        .from("raiho_user_ai_config")
        .upsert(
          { user_id: userId, config, updated_at: new Date().toISOString() },
          { onConflict: "user_id" }
        );

      if (error) throw error;
      return jsonResponse({ ok: true });
    }

    return jsonResponse({ error: "Method not allowed" }, 405);
  } catch (e) {
    console.error(e);
    return jsonResponse({ error: "Server error" }, 500);
  }
});
