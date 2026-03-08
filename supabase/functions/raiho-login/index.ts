import { createClient } from "npm:@supabase/supabase-js@2";
import * as jose from "npm:jose@5";
import bcrypt from "npm:bcryptjs@2";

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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return optionsResponse();

  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return jsonResponse({ error: "email and password required" }, 400);
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } }
    );

    const { data: user, error } = await supabaseAdmin
      .from("raiho_users")
      .select("id, email, username, display_name, avatar_url, password_hash")
      .eq("email", String(email).trim().toLowerCase())
      .single();

    if (error || !user) {
      return jsonResponse({ error: "Invalid email or password" }, 401);
    }

    const ok = await bcrypt.compare(String(password), user.password_hash);
    if (!ok) {
      return jsonResponse({ error: "Invalid username or password" }, 401);
    }

    const secret = Deno.env.get("RAIHO_JWT_SECRET");
    if (!secret) return jsonResponse({ error: "Server misconfiguration" }, 500);
    const token = await new jose.SignJWT({})
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(user.id)
      .setIssuedAt()
      .setExpirationTime("7d")
      .sign(new TextEncoder().encode(secret));

    return jsonResponse({
      token,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        display_name: user.display_name,
        avatar_url: user.avatar_url,
      },
    });
  } catch (e) {
    console.error(e);
    return jsonResponse({ error: "Server error" }, 500);
  }
});
