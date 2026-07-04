import { NextResponse } from "next/server";
import { supabaseService } from "@/lib/supabaseServiceClient";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { user, analysis } = body;

    if (!user || !user.email) {
      return NextResponse.json({ error: "Missing user email" }, { status: 400 });
    }

    // 1. Upsert the user — only use columns we KNOW exist (user_email, user_name)
    const { data: userData, error: userError } = await supabaseService
      .from("users")
      .upsert(
        {
          user_email: user.email,
          user_name: user.name || "Unknown User",
        },
        { onConflict: "user_email" }
      )
      .select("user_id")
      .single();

    if (userError) {
      // Log the real error for debugging but don't block analysis save
      console.error("❌ User upsert error:", JSON.stringify(userError, null, 2));
    }

    const userId = userData?.user_id ?? null;

    if (!userId) {
      // Fallback: try to SELECT the user instead (in case upsert succeeded but returned no data)
      const { data: existingUser, error: selectError } = await supabaseService
        .from("users")
        .select("user_id")
        .eq("user_email", user.email)
        .maybeSingle();

      if (selectError) {
        console.error("❌ User SELECT error:", JSON.stringify(selectError, null, 2));
      }

      const resolvedUserId = existingUser?.user_id ?? null;

      // 2. Insert analysis with whatever user_id we could find (nullable)
      if (analysis) {
        const { data: analysisData, error: analysisError } = await supabaseService
          .from("audio_analyses")
          .insert({
            user_id: resolvedUserId,
            record_start_time: analysis.record_start_time,
            record_end_time: analysis.record_end_time,
            ml_score: analysis.ml_score,
            is_ai: analysis.is_ai,
          })
          .select()
          .single();

        if (analysisError) {
          console.error("❌ Analysis insert error:", JSON.stringify(analysisError, null, 2));
          return NextResponse.json(
            { error: "Failed to save audio analysis", detail: analysisError },
            { status: 500 }
          );
        }

        return NextResponse.json({ success: true, user_id: resolvedUserId, analysis: analysisData });
      }

      return NextResponse.json({ success: true, user_id: resolvedUserId });
    }

    // Normal path: user upsert succeeded, insert analysis
    if (analysis) {
      console.log("Analysis being saved:", analysis);
      const { data: analysisData, error: analysisError } = await supabaseService
        .from("audio_analyses")
        .insert({
          user_id: userId,
          record_start_time: analysis.record_start_time,
          record_end_time: analysis.record_end_time,
          ml_score: analysis.ml_score,
          is_ai: analysis.is_ai,
        })
        .select()
        .single();

      if (analysisError) {
        console.error("❌ Analysis insert error:", JSON.stringify(analysisError, null, 2));
        return NextResponse.json(
          { error: "Failed to save audio analysis", detail: analysisError },
          { status: 500 }
        );
      }

      return NextResponse.json({ success: true, user_id: userId, analysis: analysisData });
    }

    return NextResponse.json({ success: true, user_id: userId });
  } catch (error: any) {
    console.error("❌ Sync API crash:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
