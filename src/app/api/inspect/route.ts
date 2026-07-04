import { supabase } from "@/lib/supabaseClient";

export async function GET() {
  try {
    // Try to insert an empty object to trigger a validation error that reveals schema or list columns
    const { data: insertData, error: insertError } = await supabase
      .from("audio_analyses")
      .insert({})
      .select();

    // Also try to query definitions from PostgREST OpenAPI spec
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const res = await fetch(`${url}/rest/v1/`, {
      headers: { apikey: anonKey || "" }
    });
    const spec = await res.json();
    const columns = spec.definitions?.audio_analyses?.properties || null;

    return Response.json({
      insertError,
      columns
    });
  } catch (err: any) {
    return Response.json({ error: err.message });
  }
}
