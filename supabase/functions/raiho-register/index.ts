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
    const body = await req.json();
    const email = body?.email?.trim()?.toLowerCase();
    const password = body?.password;
    const display_name = body?.display_name?.trim() || null;
    const username = body?.username?.trim() || null;

    if (!email || !password) {
      return jsonResponse({ error: "email and password required" }, 400);
    }
    if (password.length < 6) {
      return jsonResponse({ error: "password must be at least 6 characters" }, 400);
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } }
    );

    const password_hash = await bcrypt.hash(password, 10);

    const { data: user, error } = await supabaseAdmin
      .from("raiho_users")
      .insert({
        email,
        username,
        display_name,
        password_hash,
      })
      .select("id, email, username, display_name, avatar_url")
      .single();

    if (error) {
      if (error.code === "23505") {
        return jsonResponse({ error: "Email already registered" }, 409);
      }
      console.error(error);
      return jsonResponse({ error: "Registration failed" }, 500);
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
