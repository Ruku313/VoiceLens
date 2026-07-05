import { NextResponse } from "next/server";
import { supabaseService } from "@/lib/supabaseServiceClient";

export async function GET() {
  // Step 1: test service client connection by reading from users table
  const { data: users, error: userReadError } = await supabaseService
    .from("users")
    .select("user_id, user_email, user_name")
    .limit(3);

  // Step 2: test upsert with minimal fields (no is_active)
  const testEmail = "debug-test@voicelens.dev";
  const { data: upsertData, error: upsertError } = await supabaseService
    .from("users")
    .upsert({ user_email: testEmail, user_name: "Debug User" }, { onConflict: "user_email" })
    .select("user_id")
    .single();

  // Step 3: test audio_analyses insert (null user_id since it's nullable)
  const { data: analysisData, error: analysisError } = await supabaseService
    .from("audio_analyses")
    .insert({
      user_id: upsertData?.user_id ?? null,
      record_start_time: new Date().toISOString(),
      record_end_time: new Date().toISOString(),
      ml_score: 55,
      is_ai: false,
    })
    .select()
    .single();

  return NextResponse.json({
    userRead: { ok: !userReadError, data: users, error: userReadError },
    upsert: { ok: !upsertError, data: upsertData, error: upsertError },
    analysisInsert: { ok: !analysisError, data: analysisData, error: analysisError },
  });
}
